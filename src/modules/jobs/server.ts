import "server-only"

import { and, asc, desc, eq, inArray, isNull, lte, or } from "drizzle-orm"

import { jobs, orders, paymentProofs, savRequests } from "@/db/schema"
import type { Db } from "@/db/types"
import type { Locale } from "@/lib/i18n/config"
import { recordAuditLog } from "@/modules/audit/server"
import { deliverTransactionalEmail } from "@/modules/emails/server"
import { anonymizeOrder, expireOrder } from "@/modules/orders/server"
import { getBusinessSettings } from "@/modules/settings/server"
import { publishSocialPostSimulated } from "@/modules/social/server"
import type { EmailMode } from "@/server/config"
import type { MailPort } from "@/server/mail/types"
import type { RateLimiter } from "@/server/rate-limit"
import type { ProofStoragePort } from "@/server/storage/proof-port"
import {
  computeBackoffMs,
  type EmailJobPayload,
  type JobItem,
  type JobType,
  LOCK_TTL_MS,
  PermanentJobError,
  sanitizeJobError,
} from "./domain"
import { enqueueJob, mapJob } from "./queue"

export { enqueueJob } from "./queue"

export type JobsDatabase = Db

/** Everything the handlers need besides the database. */
export type JobDeps = {
  mail: MailPort
  proofStorage: ProofStoragePort
  adminEmail: string | undefined
  emailMode: EmailMode
  siteUrl: string
  recipientLimiter?: RateLimiter
}

type JobContext = { db: Db; deps: JobDeps; nowMs: number; idempotencyKey: string }
type JobHandler = (payload: Record<string, unknown>, context: JobContext) => Promise<void>
export type JobHandlerMap = Partial<Record<JobType, JobHandler>>

async function sendEmail(payload: EmailJobPayload, context: JobContext): Promise<void> {
  const { db, deps, nowMs } = context
  const isAdmin = payload.recipient === "admin"

  const [order] = payload.orderId
    ? await db.select().from(orders).where(eq(orders.id, payload.orderId))
    : []
  const [sav] = payload.savId
    ? await db.select().from(savRequests).where(eq(savRequests.id, payload.savId))
    : []
  const [proof] = payload.proofId
    ? await db.select().from(paymentProofs).where(eq(paymentProofs.id, payload.proofId))
    : []

  const recipient = isAdmin ? deps.adminEmail : (order?.customerEmail ?? sav?.email)
  // The record was anonymised or never had an address: nothing left to notify.
  if (!recipient) return

  const locale: Locale = order?.locale === "en" ? "en" : "fr"
  const path = sav ? "sav" : "suivi"
  const delivery = await deliverTransactionalEmail(db, deps.mail, {
    event: payload.event,
    recipientEmail: recipient,
    isAdminRecipient: isAdmin,
    emailMode: deps.emailMode,
    locale,
    orderNumber: order?.orderNumber ?? sav?.orderNumber ?? null,
    savNumber: sav?.savNumber,
    reason: payload.event === "proof_rejected" ? (proof?.rejectionReason ?? undefined) : undefined,
    trackingUrl: isAdmin
      ? `${deps.siteUrl}/admin/${sav ? "sav" : "commandes"}`
      : `${deps.siteUrl}/${locale}/${path}`,
    dedupeKey: context.idempotencyKey,
    recipientLimiter: payload.event === "order_received" ? deps.recipientLimiter : undefined,
    nowMs,
  })

  if (delivery.status === "echoue") {
    const message = delivery.lastError ?? "Envoi impossible."
    // A client error (other than throttling) will fail the same way again.
    if (/HTTP 4(?!29)\d\d/.test(message)) throw new PermanentJobError(message)
    throw new Error(message)
  }
}

const defaultHandlers: Record<JobType, JobHandler> = {
  async send_email(payload, context) {
    await sendEmail(payload as EmailJobPayload, context)
  },
  async expire_order(payload, { db, nowMs }) {
    await expireOrder(db, (payload as { orderId: string }).orderId, nowMs)
  },
  async anonymize_order(payload, { db, deps, nowMs }) {
    await anonymizeOrder(db, deps.proofStorage, (payload as { orderId: string }).orderId, nowMs)
  },
  async social_post_simulated(payload, { db, nowMs }) {
    await publishSocialPostSimulated(db, (payload as { postId: string }).postId, nowMs)
  },
}

/**
 * Queues the retention jobs that are due under the settings in force now, so that a
 * changed delay applies to existing orders.
 */
export async function sweepRetention(db: Db, nowMs: number): Promise<void> {
  const settings = await getBusinessSettings(db)
  const day = 86_400_000

  const unpaid = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.status, "recue"),
        lte(orders.createdAtMs, nowMs - settings.order_cancel_days * day),
      ),
    )
  for (const { id } of unpaid) {
    const proofs = await db
      .select({ status: paymentProofs.status })
      .from(paymentProofs)
      .where(eq(paymentProofs.orderId, id))
    if (proofs.some((p) => p.status !== "rejetee")) continue
    await enqueueJob(db, {
      type: "expire_order",
      payload: { orderId: id },
      idempotencyKey: `expire:${id}:${proofs.length}`,
      runAtMs: nowMs,
      nowMs,
    })
  }

  const cutoff = nowMs - settings.order_anonymize_days * day
  const cancelled = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.status, "annulee"),
        isNull(orders.anonymizedAtMs),
        or(
          lte(orders.cancelledAtMs, cutoff),
          and(isNull(orders.cancelledAtMs), lte(orders.updatedAtMs, cutoff)),
        ),
      ),
    )
  for (const { id } of cancelled) {
    await enqueueJob(db, {
      type: "anonymize_order",
      payload: { orderId: id },
      idempotencyKey: `anonymize:${id}`,
      runAtMs: nowMs,
      nowMs,
    })
  }
}

export type RunDueJobsResult = {
  processed: number
  succeeded: number
  failed: number
  abandoned: number
}

/** Marks due jobs as running in one transaction, so two workers never take the same one. */
async function claimDueJobs(db: Db, nowMs: number, lockTtlMs: number, maxJobs: number) {
  return db.transaction(async (tx) => {
    const due = await tx
      .select()
      .from(jobs)
      .where(
        or(
          and(inArray(jobs.status, ["en_attente", "echouee"]), lte(jobs.runAtMs, nowMs)),
          and(eq(jobs.status, "en_cours"), lte(jobs.lockedAtMs, nowMs - lockTtlMs)),
        ),
      )
      .orderBy(asc(jobs.runAtMs), asc(jobs.createdAtMs))
      .limit(maxJobs)
      .for("update", { skipLocked: true })

    for (const job of due) {
      await tx
        .update(jobs)
        .set({
          status: "en_cours",
          lockedAtMs: nowMs,
          attempts: job.attempts + 1,
          updatedAtMs: nowMs,
        })
        .where(eq(jobs.id, job.id))
    }
    return due
  })
}

/**
 * Runs due jobs and recovers stale locks. Called by `after()` once a mutation has
 * answered, by the protected cron route and by the administrator.
 */
export async function runDueJobs(
  db: Db,
  options: {
    deps: JobDeps
    nowMs?: number
    maxJobs?: number
    lockTtlMs?: number
    handlers?: JobHandlerMap
  },
): Promise<RunDueJobsResult> {
  const nowMs = options.nowMs ?? Date.now()
  await sweepRetention(db, nowMs)
  const dueJobs = await claimDueJobs(
    db,
    nowMs,
    options.lockTtlMs ?? LOCK_TTL_MS,
    options.maxJobs ?? 25,
  )

  const result: RunDueJobsResult = {
    processed: dueJobs.length,
    succeeded: 0,
    failed: 0,
    abandoned: 0,
  }

  for (const job of dueJobs) {
    const attempts = job.attempts + 1
    const type = job.type as JobType
    const handler = options.handlers?.[type] ?? defaultHandlers[type]

    try {
      const payload = JSON.parse(job.payloadJson) as Record<string, unknown>
      await handler(payload, {
        db,
        deps: options.deps,
        nowMs,
        idempotencyKey: job.idempotencyKey,
      })
      await db
        .update(jobs)
        .set({ status: "reussie", lockedAtMs: null, lastError: null, updatedAtMs: nowMs })
        .where(eq(jobs.id, job.id))
      result.succeeded += 1
    } catch (error) {
      const lastError = sanitizeJobError(error instanceof Error ? error.message : String(error))
      const abandon = error instanceof PermanentJobError || attempts >= job.maxAttempts
      await db
        .update(jobs)
        .set({
          status: abandon ? "abandonnee" : "echouee",
          lockedAtMs: null,
          lastError,
          runAtMs: abandon ? job.runAtMs : nowMs + computeBackoffMs(attempts),
          updatedAtMs: nowMs,
        })
        .where(eq(jobs.id, job.id))
      if (abandon) result.abandoned += 1
      else result.failed += 1
    }
  }

  return result
}

export async function listJobsAdmin(db: Db): Promise<JobItem[]> {
  const rows = await db.select().from(jobs).orderBy(desc(jobs.createdAtMs)).limit(200)
  return rows.map(mapJob)
}

/** Only failed or abandoned jobs can be retried. */
export async function retryAbandonedJob(
  db: Db,
  id: string,
  actorEmail: string,
  nowMs: number,
): Promise<JobItem | null> {
  const [updated] = await db
    .update(jobs)
    .set({
      status: "en_attente",
      attempts: 0,
      lockedAtMs: null,
      runAtMs: nowMs,
      lastError: null,
      updatedAtMs: nowMs,
    })
    .where(and(eq(jobs.id, id), inArray(jobs.status, ["echouee", "abandonnee"])))
    .returning()

  if (!updated) return null

  await recordAuditLog(db, {
    action: "job.retried",
    entityType: "job",
    entityId: updated.id,
    actorEmail,
    details: { type: updated.type },
    nowMs,
  })

  return mapJob(updated)
}

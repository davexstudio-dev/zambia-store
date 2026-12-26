import "server-only"

import { randomUUID } from "node:crypto"
import { desc, eq } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { jobs, orders, paymentProofs } from "@/db/schema"
import { recordAuditLog } from "@/modules/audit/server"
import {
  computeBackoffMs,
  type JobItem,
  type JobStatus,
  type JobType,
  jobPayloadSchema,
  LOCK_TTL_MS,
  sanitizeJobError,
} from "./domain"

export type JobsDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select" | "update"
>

function mapJob(row: typeof jobs.$inferSelect): JobItem {
  return {
    id: row.id,
    type: row.type as JobType,
    idempotencyKey: row.idempotencyKey,
    status: row.status as JobStatus,
    attempts: row.attempts,
    maxAttempts: row.maxAttempts,
    runAt: new Date(row.runAtMs).toISOString(),
    lastError: row.lastError,
    createdAt: new Date(row.createdAtMs).toISOString(),
    updatedAt: new Date(row.updatedAtMs).toISOString(),
  }
}

export type EnqueueJobInput = {
  type: JobType
  payload: Record<string, unknown>
  idempotencyKey: string
  runAtMs: number
  nowMs?: number
  maxAttempts?: number
}

export async function enqueueJob(db: JobsDatabase, input: EnqueueJobInput): Promise<JobItem> {
  const payload = jobPayloadSchema(input.type).parse(input.payload)
  const [existing] = await db
    .select()
    .from(jobs)
    .where(eq(jobs.idempotencyKey, input.idempotencyKey.trim()))
  if (existing) {
    return mapJob(existing)
  }

  const nowMs = input.nowMs ?? Date.now()
  const [inserted] = await db
    .insert(jobs)
    .values({
      id: randomUUID(),
      type: input.type,
      payloadJson: JSON.stringify(payload),
      idempotencyKey: input.idempotencyKey.trim(),
      status: "en_attente",
      attempts: 0,
      maxAttempts: input.maxAttempts ?? 3,
      runAtMs: input.runAtMs,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    })
    .returning()

  if (!inserted) {
    throw new Error("Impossible d'ajouter la tâche.")
  }
  return mapJob(inserted)
}

export type JobHandlerMap = Partial<
  Record<
    JobType,
    (payload: Record<string, unknown>, db: JobsDatabase, nowMs: number) => Promise<void>
  >
>

const defaultHandlers: Record<
  JobType,
  (payload: Record<string, unknown>, db: JobsDatabase, nowMs: number) => Promise<void>
> = {
  async expire_order(payload, db, nowMs) {
    const { orderId } = payload as { orderId: string }
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId))
    if (!order || order.status !== "recue") return

    const proofs = await db.select().from(paymentProofs).where(eq(paymentProofs.orderId, orderId))
    const hasBlockingProof = proofs.some(
      (p) => p.status === "en_attente" || p.status === "acceptee",
    )
    if (hasBlockingProof) return

    await db
      .update(orders)
      .set({ status: "annulee", updatedAtMs: nowMs })
      .where(eq(orders.id, orderId))
  },

  async anonymize_order(payload, db, nowMs) {
    const { orderId } = payload as { orderId: string }
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId))
    if (!order || order.status !== "annulee") return

    await db
      .update(orders)
      .set({
        customerName: "Anonyme",
        customerPhone: "0000000000",
        deliveryAddress: "Anonymisée",
        customerEmail: null,
        updatedAtMs: nowMs,
      })
      .where(eq(orders.id, orderId))
  },

  async social_post_simulated() {
    // Publication sociale simulée : aucun appel réseau vers un réseau social.
  },
}

export type RunDueJobsResult = {
  processed: number
  succeeded: number
  failed: number
  abandoned: number
}

/**
 * Exécute les tâches échues (en_attente, echouee) et récupère les verrous périmés (en_cours).
 * Appelée directement par after(), par la route cron CRON_SECRET et par l'admin.
 */
export async function runDueJobs(
  db: JobsDatabase,
  options: {
    nowMs?: number
    maxJobs?: number
    lockTtlMs?: number
    handlers?: JobHandlerMap
  } = {},
): Promise<RunDueJobsResult> {
  const nowMs = options.nowMs ?? Date.now()
  const maxJobs = options.maxJobs ?? 25
  const lockTtlMs = options.lockTtlMs ?? LOCK_TTL_MS

  const allJobs = await db.select().from(jobs).orderBy(desc(jobs.createdAtMs))
  const dueJobs = allJobs
    .filter((job) => {
      if (job.status === "en_attente" || job.status === "echouee") {
        return job.runAtMs <= nowMs
      }
      if (job.status === "en_cours") {
        return (job.lockedAtMs ?? 0) <= nowMs - lockTtlMs
      }
      return false
    })
    .slice(0, maxJobs)

  let succeeded = 0
  let failed = 0
  let abandoned = 0

  for (const job of dueJobs) {
    const nextAttempts = job.attempts + 1
    await db
      .update(jobs)
      .set({
        status: "en_cours",
        lockedAtMs: nowMs,
        attempts: nextAttempts,
        updatedAtMs: nowMs,
      })
      .where(eq(jobs.id, job.id))

    const type = job.type as JobType
    const handler = options.handlers?.[type] ?? defaultHandlers[type]

    try {
      const payload = JSON.parse(job.payloadJson) as Record<string, unknown>
      await handler(payload, db, nowMs)
      await db
        .update(jobs)
        .set({
          status: "reussie",
          lockedAtMs: null,
          lastError: null,
          updatedAtMs: nowMs,
        })
        .where(eq(jobs.id, job.id))
      succeeded += 1
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : String(error)
      const lastError = sanitizeJobError(rawMessage)
      const isAbandoned = nextAttempts >= job.maxAttempts
      await db
        .update(jobs)
        .set({
          status: isAbandoned ? "abandonnee" : "echouee",
          lockedAtMs: null,
          lastError,
          runAtMs: isAbandoned ? job.runAtMs : nowMs + computeBackoffMs(nextAttempts),
          updatedAtMs: nowMs,
        })
        .where(eq(jobs.id, job.id))
      if (isAbandoned) {
        abandoned += 1
      } else {
        failed += 1
      }
    }
  }

  return {
    processed: dueJobs.length,
    succeeded,
    failed,
    abandoned,
  }
}

export async function listJobsAdmin(db: JobsDatabase): Promise<JobItem[]> {
  const rows = await db.select().from(jobs).orderBy(desc(jobs.createdAtMs))
  return rows.map(mapJob)
}

export async function retryAbandonedJob(
  db: JobsDatabase,
  id: string,
  actorEmail: string,
  nowMs: number,
): Promise<JobItem | null> {
  const [existing] = await db.select().from(jobs).where(eq(jobs.id, id))
  if (!existing) return null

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
    .where(eq(jobs.id, id))
    .returning()

  if (!updated) return null

  await recordAuditLog(db, {
    action: "job.retried",
    entityType: "job",
    entityId: existing.id,
    actorEmail,
    details: { type: existing.type },
    nowMs,
  })

  return mapJob(updated)
}

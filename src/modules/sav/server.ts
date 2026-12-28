import "server-only"

import { randomUUID } from "node:crypto"
import { and, asc, desc, eq, sql } from "drizzle-orm"

import { savMessages, savNumberSeq, savRequests } from "@/db/schema"
import type { Db } from "@/db/types"
import { recordAuditLog } from "@/modules/audit/server"
import { enqueueEmail } from "@/modules/jobs/queue"
import {
  generateSavTrackingCode,
  hashSavTrackingCode,
  verifySavTrackingCode,
} from "@/modules/sav/tracking-code"
import {
  canTransitionSavStatus,
  type SavAuthorRole,
  type SavStatus,
  type SavThread,
} from "./domain"

export type SavDatabase = Db

async function buildThread(db: SavDatabase, requestId: string): Promise<SavThread | null> {
  const [req] = await db.select().from(savRequests).where(eq(savRequests.id, requestId))
  if (!req) return null

  const msgs = await db
    .select()
    .from(savMessages)
    .where(eq(savMessages.requestId, requestId))
    .orderBy(asc(savMessages.createdAtMs))

  return {
    id: req.id,
    savNumber: req.savNumber,
    subject: req.subject,
    orderNumber: req.orderNumber,
    status: req.status as SavStatus,
    createdAt: new Date(req.createdAtMs).toISOString(),
    updatedAt: new Date(req.updatedAtMs).toISOString(),
    messages: msgs.map((m) => ({
      id: m.id,
      authorRole: m.authorRole as SavAuthorRole,
      body: m.body,
      createdAt: new Date(m.createdAtMs).toISOString(),
    })),
  }
}

export async function createSavRequest(
  db: SavDatabase,
  input: { subject: string; message: string; orderNumber?: string; email?: string },
  nowMs: number,
): Promise<{ id: string; savNumber: string; trackingCode: string; status: SavStatus }> {
  const id = randomUUID()
  const year = new Date(nowMs).getUTCFullYear()
  const trackingCode = generateSavTrackingCode()
  const trackingCodeHash = hashSavTrackingCode(trackingCode)

  const savNumber = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(savRequests)
      .values({
        id,
        savNumber: sql`(SELECT ${`SAV-${year}-`}::text || lpad(n::text, greatest(length(n::text), 4), '0') FROM nextval(${savNumberSeq.seqName}::regclass) AS n)`,
        trackingCodeHash,
        subject: input.subject.trim(),
        orderNumber: input.orderNumber?.trim().toUpperCase() || null,
        email: input.email?.trim() || null,
        status: "ouverte",
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      })
      .returning({ savNumber: savRequests.savNumber })
    if (!inserted) throw new Error("SAV insert failed.")
    await tx.insert(savMessages).values({
      id: randomUUID(),
      requestId: id,
      authorRole: "client",
      body: input.message.trim(),
      createdAtMs: nowMs,
    })
    await enqueueEmail(
      tx,
      { event: "admin_new_sav", recipient: "admin", entityId: id, savId: id },
      nowMs,
    )
    return inserted.savNumber
  })

  return { id, savNumber, trackingCode, status: "ouverte" }
}

export async function lookupSavRequest(
  db: SavDatabase,
  savNumber: string,
  trackingCode: string,
): Promise<SavThread | null> {
  const [req] = await db
    .select()
    .from(savRequests)
    .where(eq(savRequests.savNumber, savNumber.trim().toUpperCase()))

  if (!req) return null
  if (!verifySavTrackingCode(trackingCode, req.trackingCodeHash)) {
    return null
  }
  return buildThread(db, req.id)
}

export async function replyToSavAsClient(
  db: SavDatabase,
  input: { savNumber: string; trackingCode: string; body: string },
  nowMs: number,
): Promise<SavThread | null> {
  const found = await lookupSavRequest(db, input.savNumber, input.trackingCode)
  if (!found) return null

  await db.transaction(async (tx) => {
    await tx.insert(savMessages).values({
      id: randomUUID(),
      requestId: found.id,
      authorRole: "client",
      body: input.body.trim(),
      createdAtMs: nowMs,
    })
    await tx.update(savRequests).set({ updatedAtMs: nowMs }).where(eq(savRequests.id, found.id))
  })

  return buildThread(db, found.id)
}

export async function listSavRequestsAdmin(db: SavDatabase): Promise<SavThread[]> {
  const rows = await db.select().from(savRequests).orderBy(desc(savRequests.createdAtMs))
  const threads: SavThread[] = []
  for (const row of rows) {
    const thread = await buildThread(db, row.id)
    if (thread) threads.push(thread)
  }
  return threads
}

export async function replyToSavAsAdmin(
  db: SavDatabase,
  input: { id: string; body: string },
  actorEmail: string,
  nowMs: number,
): Promise<SavThread | null> {
  const [req] = await db.select().from(savRequests).where(eq(savRequests.id, input.id))
  if (!req) return null

  await db.transaction(async (tx) => {
    const messageId = randomUUID()
    await tx.insert(savMessages).values({
      id: messageId,
      requestId: req.id,
      authorRole: "admin",
      body: input.body.trim(),
      createdAtMs: nowMs,
    })
    await tx.update(savRequests).set({ updatedAtMs: nowMs }).where(eq(savRequests.id, req.id))
    await recordAuditLog(tx, {
      action: "sav.replied",
      entityType: "sav_request",
      entityId: req.savNumber,
      actorEmail,
      nowMs,
    })
    if (req.email) {
      await enqueueEmail(
        tx,
        { event: "sav_reply", recipient: "customer", entityId: messageId, savId: req.id },
        nowMs,
      )
    }
  })

  return buildThread(db, req.id)
}

export type SavTransitionResult =
  { ok: true; thread: SavThread } | { ok: false; reason: "not_found" | "invalid_transition" }

export async function transitionSavStatusAdmin(
  db: SavDatabase,
  input: { id: string; status: SavStatus },
  actorEmail: string,
  nowMs: number,
): Promise<SavTransitionResult> {
  const [req] = await db.select().from(savRequests).where(eq(savRequests.id, input.id))
  if (!req) return { ok: false, reason: "not_found" }

  const currentStatus = req.status as SavStatus
  if (!canTransitionSavStatus(currentStatus, input.status)) {
    return { ok: false, reason: "invalid_transition" }
  }

  const [updated] = await db
    .update(savRequests)
    .set({ status: input.status, updatedAtMs: nowMs })
    .where(and(eq(savRequests.id, req.id), eq(savRequests.status, currentStatus)))
    .returning({ id: savRequests.id })
  if (!updated) return { ok: false, reason: "invalid_transition" }

  await recordAuditLog(db, {
    action: "sav.status_changed",
    entityType: "sav_request",
    entityId: req.savNumber,
    actorEmail,
    details: { from: currentStatus, to: input.status },
    nowMs,
  })

  const thread = await buildThread(db, req.id)
  if (!thread) return { ok: false, reason: "not_found" }
  return { ok: true, thread }
}

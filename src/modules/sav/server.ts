import "server-only"

import { randomUUID } from "node:crypto"
import { asc, desc, eq } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { savMessages, savRequests } from "@/db/schema"
import { recordAuditLog } from "@/modules/audit/server"
import {
  canTransitionSavStatus,
  formatSavNumber,
  generateSavTrackingCode,
  hashSavTrackingCode,
  type SavAuthorRole,
  type SavStatus,
  type SavThread,
  verifySavTrackingCode,
} from "./domain"

export type SavDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select" | "update"
>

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
  const existing = await db.select({ id: savRequests.id }).from(savRequests)
  const year = new Date(nowMs).getUTCFullYear()
  const savNumber = formatSavNumber(year, existing.length + 1)
  const trackingCode = generateSavTrackingCode()
  const trackingCodeHash = hashSavTrackingCode(trackingCode)

  await db.insert(savRequests).values({
    id,
    savNumber,
    trackingCodeHash,
    subject: input.subject.trim(),
    orderNumber: input.orderNumber?.trim() || null,
    email: input.email?.trim() || null,
    status: "ouverte",
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  })

  await db.insert(savMessages).values({
    id: randomUUID(),
    requestId: id,
    authorRole: "client",
    body: input.message.trim(),
    createdAtMs: nowMs,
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

  await db.insert(savMessages).values({
    id: randomUUID(),
    requestId: found.id,
    authorRole: "client",
    body: input.body.trim(),
    createdAtMs: nowMs,
  })
  await db.update(savRequests).set({ updatedAtMs: nowMs }).where(eq(savRequests.id, found.id))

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

  await db.insert(savMessages).values({
    id: randomUUID(),
    requestId: req.id,
    authorRole: "admin",
    body: input.body.trim(),
    createdAtMs: nowMs,
  })
  await db.update(savRequests).set({ updatedAtMs: nowMs }).where(eq(savRequests.id, req.id))

  await recordAuditLog(db, {
    action: "sav.replied",
    entityType: "sav_request",
    entityId: req.savNumber,
    actorEmail,
    nowMs,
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

  await db
    .update(savRequests)
    .set({ status: input.status, updatedAtMs: nowMs })
    .where(eq(savRequests.id, req.id))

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

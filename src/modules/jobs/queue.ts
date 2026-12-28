import "server-only"

import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"

import { jobs } from "@/db/schema"
import type { Db } from "@/db/types"
import {
  type EmailJobPayload,
  type JobItem,
  type JobStatus,
  type JobType,
  jobPayloadSchema,
} from "./domain"

export function mapJob(row: typeof jobs.$inferSelect): JobItem {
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

/** Adds a job once per idempotency key. Pass a transaction to enqueue with the business write. */
export async function enqueueJob(db: Db, input: EnqueueJobInput): Promise<JobItem> {
  const payload = jobPayloadSchema(input.type).parse(input.payload)
  const idempotencyKey = input.idempotencyKey.trim()
  const nowMs = input.nowMs ?? Date.now()

  await db
    .insert(jobs)
    .values({
      id: randomUUID(),
      type: input.type,
      payloadJson: JSON.stringify(payload),
      idempotencyKey,
      status: "en_attente",
      attempts: 0,
      maxAttempts: input.maxAttempts ?? 3,
      runAtMs: input.runAtMs,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    })
    .onConflictDoNothing({ target: jobs.idempotencyKey })

  const [row] = await db.select().from(jobs).where(eq(jobs.idempotencyKey, idempotencyKey))
  if (!row) throw new Error("Impossible d'ajouter la tâche.")
  return mapJob(row)
}

/** Payloads carry identifiers only: addresses are read from the database at send time. */
export async function enqueueEmail(
  db: Db,
  { entityId, ...payload }: EmailJobPayload & { entityId: string },
  nowMs: number,
): Promise<void> {
  await enqueueJob(db, {
    type: "send_email",
    payload,
    idempotencyKey: `email:${payload.event}:${entityId}`,
    runAtMs: nowMs,
    nowMs,
    maxAttempts: 5,
  })
}

import "server-only"

import { randomUUID } from "node:crypto"
import { desc } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { auditLogs } from "@/db/schema"
import { type AuditDetails, type AuditLogEntry, sanitizeAuditDetails } from "./domain"

export type AuditDatabase = Pick<PgDatabase<PgQueryResultHKT, typeof schema>, "insert" | "select">

export type RecordAuditLogInput = {
  action: string
  entityType: string
  entityId: string
  actorEmail: string
  details?: Record<string, unknown>
  nowMs?: number
}

export async function recordAuditLog(
  db: AuditDatabase,
  input: RecordAuditLogInput,
): Promise<AuditLogEntry> {
  const createdAtMs = input.nowMs ?? Date.now()
  const details = sanitizeAuditDetails(input.details)
  const id = randomUUID()

  await db.insert(auditLogs).values({
    id,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    actorEmail: input.actorEmail,
    detailsJson: JSON.stringify(details),
    createdAtMs,
  })

  return {
    id,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    actorEmail: input.actorEmail,
    details,
    createdAt: new Date(createdAtMs).toISOString(),
  }
}

export async function listAuditLogs(db: AuditDatabase, limit = 100): Promise<AuditLogEntry[]> {
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAtMs)).limit(limit)

  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    actorEmail: row.actorEmail,
    details: JSON.parse(row.detailsJson) as AuditDetails,
    createdAt: new Date(row.createdAtMs).toISOString(),
  }))
}

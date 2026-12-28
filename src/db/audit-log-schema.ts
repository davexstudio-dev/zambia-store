import { bigint, pgTable, text } from "drizzle-orm/pg-core"

/**
 * Journal d'audit administratif. Ne contient jamais de donnée personnelle sensible ni de secret :
 * `detailsJson` est nettoyé par `sanitizeAuditDetails` avant insertion.
 */
export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  actorEmail: text("actor_email").notNull(),
  detailsJson: text("details_json").notNull().default("{}"),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type AuditLogRow = typeof auditLogs.$inferSelect

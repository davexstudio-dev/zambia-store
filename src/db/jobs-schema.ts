import { bigint, integer, pgTable, text } from "drizzle-orm/pg-core"

export const jobs = pgTable("jobs", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  payloadJson: text("payload_json").notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  status: text("status").notNull().default("en_attente"),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(3),
  runAtMs: bigint("run_at_ms", { mode: "number" }).notNull(),
  lockedAtMs: bigint("locked_at_ms", { mode: "number" }),
  lastError: text("last_error"),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
  updatedAtMs: bigint("updated_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type JobRow = typeof jobs.$inferSelect

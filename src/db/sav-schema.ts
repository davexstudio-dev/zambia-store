import { bigint, pgSequence, pgTable, text } from "drizzle-orm/pg-core"

export const savNumberSeq = pgSequence("sav_number_seq")

export const savRequests = pgTable("sav_requests", {
  id: text("id").primaryKey(),
  savNumber: text("sav_number").notNull().unique(),
  trackingCodeHash: text("tracking_code_hash").notNull(),
  subject: text("subject").notNull(),
  orderNumber: text("order_number"),
  email: text("email"),
  status: text("status").notNull().default("ouverte"),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
  updatedAtMs: bigint("updated_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export const savMessages = pgTable("sav_messages", {
  id: text("id").primaryKey(),
  requestId: text("request_id")
    .notNull()
    .references(() => savRequests.id, { onDelete: "cascade" }),
  authorRole: text("author_role").notNull(),
  body: text("body").notNull(),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type SavRequestRow = typeof savRequests.$inferSelect
export type SavMessageRow = typeof savMessages.$inferSelect

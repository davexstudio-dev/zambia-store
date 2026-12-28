import { bigint, pgTable, text } from "drizzle-orm/pg-core"

/**
 * Journal des livraisons d'e-mails transactionnels.
 * Ne stocke jamais d'adresse e-mail en clair ni de code de suivi.
 */
export const emailDeliveries = pgTable("email_deliveries", {
  id: text("id").primaryKey(),
  /** Idempotency key of the job that sends this message: retries update one row. */
  dedupeKey: text("dedupe_key").unique(),
  event: text("event").notNull(),
  recipientMasked: text("recipient_masked").notNull(),
  locale: text("locale").notNull().default("fr"),
  orderNumber: text("order_number"),
  status: text("status").notNull().default("en_attente"),
  lastError: text("last_error"),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
  updatedAtMs: bigint("updated_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type EmailDeliveryRow = typeof emailDeliveries.$inferSelect

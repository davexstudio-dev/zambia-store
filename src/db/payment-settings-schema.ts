import { bigint, pgTable, text } from "drizzle-orm/pg-core"

/** Coordonnées de paiement, chiffrées au repos (AES-256-GCM). */
export const paymentSettings = pgTable("payment_settings", {
  method: text("method").primaryKey(),
  encryptedValue: text("encrypted_value").notNull(),
  updatedBy: text("updated_by").notNull(),
  updatedAtMs: bigint("updated_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

import { bigint, integer, pgTable, text } from "drizzle-orm/pg-core"

/**
 * Compteurs de limitation de débit persistés dans Postgres (politique nommée + clé client).
 * Utilise une fenêtre fixe compatible avec l'horloge injectable des tests PGlite.
 */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAtMs: bigint("reset_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type RateLimitRow = typeof rateLimits.$inferSelect

import { bigint, integer, pgTable, text } from "drizzle-orm/pg-core"

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  valueInt: integer("value_int").notNull(),
  updatedBy: text("updated_by").notNull(),
  updatedAtMs: bigint("updated_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type SettingRow = typeof settings.$inferSelect

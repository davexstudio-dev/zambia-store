import { bigint, pgTable, primaryKey, text } from "drizzle-orm/pg-core"

export const colors = pgTable("colors", {
  id: text("id").primaryKey(),
  hex: text("hex").notNull(),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
})

export const colorLabels = pgTable(
  "color_labels",
  {
    colorId: text("color_id")
      .notNull()
      .references(() => colors.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    label: text("label").notNull(),
    status: text("status").notNull().default("proposee"),
    updatedBy: text("updated_by").notNull(),
    updatedAtMs: bigint("updated_at_ms", { mode: "number" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.colorId, table.locale] })],
)

export const colorLabelHistory = pgTable("color_label_history", {
  id: text("id").primaryKey(),
  colorId: text("color_id")
    .notNull()
    .references(() => colors.id, { onDelete: "cascade" }),
  locale: text("locale").notNull(),
  label: text("label").notNull(),
  status: text("status").notNull(),
  actorEmail: text("actor_email").notNull(),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
})

export type ColorRow = typeof colors.$inferSelect
export type ColorLabelRow = typeof colorLabels.$inferSelect
export type ColorLabelHistoryRow = typeof colorLabelHistory.$inferSelect

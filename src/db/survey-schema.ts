import { bigint, pgTable, text } from "drizzle-orm/pg-core"

export const surveyResponses = pgTable("survey_responses", {
  id: text("id").primaryKey(),
  occasion: text("occasion").notNull(),
  orderNumber: text("order_number"),
  preferredCut: text("preferred_cut"),
  budgetBand: text("budget_band"),
  discoveryChannel: text("discovery_channel"),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type SurveyResponseRow = typeof surveyResponses.$inferSelect

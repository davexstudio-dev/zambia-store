import "server-only"

import { randomUUID } from "node:crypto"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { surveyResponses } from "@/db/schema"
import {
  emptySurveySummary,
  SURVEY_UNSPECIFIED,
  type SurveyOccasion,
  type SurveySummary,
 } from "./domain"

export type SurveyDatabase = Pick<PgDatabase<PgQueryResultHKT, typeof schema>, "insert" | "select">

export async function submitSurveyResponse(
  db: SurveyDatabase,
  input: {
    occasion?: SurveyOccasion
    orderNumber?: string
    preferredCut?: string
    budgetBand?: string
    discoveryChannel?: string
  },
  nowMs: number,
): Promise<{ id: string }> {
  const id = randomUUID()
  await db.insert(surveyResponses).values({
    id,
    occasion: input.occasion ?? SURVEY_UNSPECIFIED,
    orderNumber: input.orderNumber ?? null,
    preferredCut: input.preferredCut?.trim() || null,
    budgetBand: input.budgetBand?.trim() || null,
    discoveryChannel: input.discoveryChannel?.trim() || null,
    createdAtMs: nowMs,
  })
  return { id }
}

export async function getSurveySummaryAdmin(db: SurveyDatabase): Promise<SurveySummary> {
  const rows = await db.select().from(surveyResponses)
  const summary = emptySurveySummary()
  summary.total = rows.length
  for (const row of rows) {
    const key = row.occasion as keyof SurveySummary["byOccasion"]
    if (key in summary.byOccasion) {
      summary.byOccasion[key] += 1
    }
  }
  return summary
}

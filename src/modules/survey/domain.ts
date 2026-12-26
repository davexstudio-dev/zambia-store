export const SURVEY_OCCASIONS = ["quotidien", "cadeau", "evenement", "equipe", "autre"] as const
export type SurveyOccasion = (typeof SURVEY_OCCASIONS)[number]

export type SurveySummary = {
  total: number
  byOccasion: Record<SurveyOccasion, number>
}

export function emptySurveySummary(): SurveySummary {
  return {
    total: 0,
    byOccasion: {
      quotidien: 0,
      cadeau: 0,
      evenement: 0,
      equipe: 0,
      autre: 0,
    },
  }
}

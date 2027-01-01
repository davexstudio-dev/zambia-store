export const SURVEY_OCCASIONS = ["quotidien", "cadeau", "evenement", "equipe", "autre"] as const
export type SurveyOccasion = (typeof SURVEY_OCCASIONS)[number]

/** Ligne de synthèse des réponses envoyées sans occasion. */
export const SURVEY_UNSPECIFIED = "non_specifie" as const

export type SurveySummary = {
  total: number
  byOccasion: Record<SurveyOccasion | typeof SURVEY_UNSPECIFIED, number>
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
      non_specifie: 0,
    },
  }
}

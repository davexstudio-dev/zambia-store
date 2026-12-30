import { z } from "zod"

import { base } from "./base"

const occasionSchema = z.enum(["quotidien", "cadeau", "evenement", "equipe", "autre"])

export const surveyContract = {
  submit: base
    .route({ method: "POST", path: "/survey", summary: "Soumettre une réponse d'étude" })
    .input(
      z
        .object({
          occasion: occasionSchema.optional(),
          orderNumber: z
            .string()
            .regex(/^ZB-\d{4}-\d{4,}$/)
            .optional(),
          preferredCut: z.string().max(40).optional(),
          budgetBand: z.string().max(40).optional(),
          discoveryChannel: z.string().max(40).optional(),
        })
        .refine(
          (input) =>
            input.occasion || input.preferredCut || input.budgetBand || input.discoveryChannel,
          { message: "Réponse vide." },
        ),
    )
    .output(z.object({ id: z.string() })),

  adminSummary: base
    .route({ method: "GET", path: "/admin/survey", summary: "Synthèse de l'étude" })
    .output(
      z.object({
        total: z.number().int().nonnegative(),
        byOccasion: z.object({
          quotidien: z.number().int().nonnegative(),
          cadeau: z.number().int().nonnegative(),
          evenement: z.number().int().nonnegative(),
          equipe: z.number().int().nonnegative(),
          autre: z.number().int().nonnegative(),
          non_specifie: z.number().int().nonnegative(),
        }),
      }),
    ),
}

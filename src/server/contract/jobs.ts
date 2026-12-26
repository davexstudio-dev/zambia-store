import { z } from "zod"

import { base } from "./base"

const jobItemSchema = z.object({
  id: z.string(),
  type: z.enum(["expire_order", "anonymize_order", "social_post_simulated"]),
  idempotencyKey: z.string(),
  status: z.enum(["en_attente", "en_cours", "reussie", "echouee", "abandonnee"]),
  attempts: z.number().int().nonnegative(),
  maxAttempts: z.number().int().positive(),
  runAt: z.string(),
  lastError: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const jobsContract = {
  adminList: base
    .route({ method: "GET", path: "/admin/jobs", summary: "Lister les tâches" })
    .output(z.array(jobItemSchema)),

  adminRunNow: base
    .route({ method: "POST", path: "/admin/jobs/run", summary: "Traiter les tâches échues" })
    .output(
      z.object({
        processed: z.number().int().nonnegative(),
        succeeded: z.number().int().nonnegative(),
        failed: z.number().int().nonnegative(),
        abandoned: z.number().int().nonnegative(),
      }),
    ),

  adminRetry: base
    .route({ method: "POST", path: "/admin/jobs/retry", summary: "Relancer une tâche" })
    .input(z.object({ id: z.string().min(1) }))
    .output(jobItemSchema),
}

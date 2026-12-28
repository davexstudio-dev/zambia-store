import { z } from "zod"

import { base } from "./base"

const settingsSchema = z.object({
  order_cancel_days: z.number().int().min(1).max(90),
  order_anonymize_days: z.number().int().min(30).max(365),
})

export const settingsContract = {
  adminGet: base
    .route({ method: "GET", path: "/admin/settings", summary: "Paramètres métier" })
    .output(settingsSchema),

  adminUpdate: base
    .route({ method: "PATCH", path: "/admin/settings", summary: "Mettre à jour un paramètre" })
    .input(
      z.object({
        key: z.enum(["order_cancel_days", "order_anonymize_days"]),
        value: z.number().int(),
      }),
    )
    .output(settingsSchema),
}

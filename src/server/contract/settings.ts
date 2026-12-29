import { z } from "zod"

import { isValidPaymentValue, PAYMENT_METHOD_IDS } from "@/modules/payments/domain"

import { base } from "./base"

const settingsSchema = z.object({
  order_cancel_days: z.number().int().min(1).max(90),
  order_anonymize_days: z.number().int().min(30).max(365),
})

const paymentListSchema = z.array(
  z.object({
    id: z.enum(PAYMENT_METHOD_IDS),
    label: z.string(),
    configured: z.boolean(),
    maskedValue: z.string().nullable(),
    updatedAt: z.string().nullable(),
  }),
)

export const settingsContract = {
  adminPaymentList: base
    .route({ method: "GET", path: "/admin/settings/payments", summary: "Paiements, masqués" })
    .output(paymentListSchema),

  adminPaymentSet: base
    .route({
      method: "PATCH",
      path: "/admin/settings/payments",
      summary: "Remplacer ou retirer une coordonnée de paiement",
    })
    .input(
      z
        .object({ id: z.enum(PAYMENT_METHOD_IDS), value: z.string().trim().max(60) })
        .refine((input) => !input.value || isValidPaymentValue(input.id, input.value), {
          message: "Format invalide.",
          path: ["value"],
        }),
    )
    .output(paymentListSchema),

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

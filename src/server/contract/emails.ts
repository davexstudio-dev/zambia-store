import { z } from "zod"

import { EMAIL_DELIVERY_STATUSES } from "@/modules/emails/domain"
import { base } from "./base"

const emailDeliverySchema = z.object({
  id: z.string(),
  event: z.enum([
    "order_received",
    "proof_received",
    "proof_accepted",
    "proof_rejected",
    "order_validated",
    "order_shipped",
    "order_cancelled",
    "sav_reply",
    "admin_new_order",
    "admin_proof_pending",
    "admin_new_sav",
  ]),
  recipientMasked: z.string(),
  locale: z.enum(["fr", "en"]),
  orderNumber: z.string().nullable(),
  status: z.enum(EMAIL_DELIVERY_STATUSES),
  lastError: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const emailsContract = {
  adminMode: base
    .route({ method: "GET", path: "/admin/emails/mode", summary: "Mode d'envoi actif" })
    .output(z.object({ mode: z.enum(["sandbox", "live"]) })),

  adminList: base
    .route({ method: "GET", path: "/admin/emails", summary: "Journal des livraisons e-mail" })
    .output(z.array(emailDeliverySchema)),

  adminRetry: base
    .route({ method: "POST", path: "/admin/emails/retry", summary: "Relancer un envoi" })
    .input(z.object({ id: z.string().min(1) }))
    .output(z.object({ queued: z.literal(true) })),
}

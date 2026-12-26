import { z } from "zod"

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
  status: z.enum(["en_attente", "envoye", "echoue", "non_envoye_sandbox"]),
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
}

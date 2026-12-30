import { z } from "zod"

import { base } from "./base"

const total = z.number().int().nonnegative()

export const dashboardContract = {
  adminSummary: base
    .route({ method: "GET", path: "/admin/dashboard", summary: "Compteurs d'administration" })
    .output(
      z.object({
        orders: z.object({ recue: total, validee: total, en_suivi: total, annulee: total }),
        pendingProofs: total,
        openSav: total,
        failedEmails: total,
        unsentEmails: total,
        unreadablePayments: total,
        emailMode: z.enum(["sandbox", "live"]),
      }),
    ),
}

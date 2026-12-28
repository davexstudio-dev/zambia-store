import { z } from "zod"

import { base } from "./base"

const socialPostSchema = z.object({
  id: z.string(),
  message: z.string(),
  productSlug: z.string().nullable(),
  status: z.enum(["planifiee", "publiee_simulee"]),
  scheduledAt: z.string(),
  publishedAt: z.string().nullable(),
})

export const socialContract = {
  adminList: base
    .route({ method: "GET", path: "/admin/social", summary: "Publications préparées (simulées)" })
    .output(z.array(socialPostSchema)),

  adminSchedule: base
    .route({ method: "POST", path: "/admin/social", summary: "Programmer une publication simulée" })
    .input(
      z.object({
        message: z.string().trim().min(3).max(500),
        productSlug: z.string().max(80).optional(),
        scheduledAt: z.iso.datetime(),
      }),
    )
    .output(socialPostSchema),
}

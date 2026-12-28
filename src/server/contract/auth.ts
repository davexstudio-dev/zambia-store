import { z } from "zod"

import { base } from "./base"

export const authContract = {
  session: base
    .route({ method: "GET", path: "/auth/session", summary: "Session administrateur" })
    .output(
      z.object({
        authenticated: z.boolean(),
        email: z.string().optional(),
      }),
    ),
  login: base
    .route({ method: "POST", path: "/auth/login", summary: "Connexion administrateur" })
    .input(
      z.object({
        email: z.email(),
        password: z.string().min(1),
      }),
    )
    .output(
      z.object({
        ok: z.literal(true),
        email: z.string(),
      }),
    ),
  logout: base
    .route({ method: "POST", path: "/auth/logout", summary: "Déconnexion administrateur" })
    .output(z.object({ ok: z.literal(true) })),
}

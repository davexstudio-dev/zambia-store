import { z } from "zod"

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/domain"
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
  // La réponse est la même que le compte existe ou non.
  requestPasswordReset: base
    .route({ method: "POST", path: "/auth/password-reset", summary: "Demander un lien" })
    .input(z.object({ email: z.email() }))
    .output(z.object({ ok: z.literal(true) })),
  resetPassword: base
    .route({
      method: "POST",
      path: "/auth/password-reset/confirm",
      summary: "Choisir un nouveau mot de passe",
    })
    .input(
      z.object({
        accessToken: z.string().min(1).max(4096),
        refreshToken: z.string().min(1).max(512),
        password: z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH),
      }),
    )
    .output(z.object({ ok: z.literal(true) })),
  logout: base
    .route({ method: "POST", path: "/auth/logout", summary: "Déconnexion administrateur" })
    .output(z.object({ ok: z.literal(true) })),
}

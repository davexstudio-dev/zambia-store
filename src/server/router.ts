import { implement } from "@orpc/server"

import { checkHealth } from "@/modules/health/server"
import { isAuthorizedAdminEmail } from "./auth/guard"
import type { Context } from "./context"
import { contract } from "./contract"
import type { RateLimitPolicy } from "./rate-limit"

export const os = implement(contract).$context<Context>()

/** Middleware : limite le débit par client selon une politique nommée. */
export function rateLimited(policy: RateLimitPolicy = "default") {
  return os.middleware(async ({ context, next, errors }) => {
    const { success, retryAfterSeconds } = await context.rateLimiters[policy].limit(
      context.clientKey,
    )
    if (!success) {
      throw errors.RATE_LIMITED({ data: { retryAfterSeconds } })
    }
    return next()
  })
}

/** Middleware : vérifie la session Supabase Auth et la correspondance exacte avec ADMIN_EMAIL. */
export const requireAdmin = os.middleware(async ({ context, next, errors }) => {
  const user = await context.auth.getSession(context.reqHeaders)
  if (!user || !isAuthorizedAdminEmail(user.email, context.config.adminEmail)) {
    throw errors.UNAUTHORIZED()
  }
  return next({ context: { admin: user } })
})

const health = {
  check: os.health.check.use(rateLimited("default")).handler(async ({ context }) => {
    return checkHealth(context.healthProbe, context.now())
  }),
}

const auth = {
  session: os.auth.session.use(rateLimited("default")).handler(async ({ context }) => {
    const user = await context.auth.getSession(context.reqHeaders)
    if (!user || !isAuthorizedAdminEmail(user.email, context.config.adminEmail)) {
      return { authenticated: false }
    }
    return { authenticated: true, email: user.email }
  }),
  login: os.auth.login.use(rateLimited("login")).handler(async ({ input, context, errors }) => {
    if (!isAuthorizedAdminEmail(input.email, context.config.adminEmail)) {
      throw errors.UNAUTHORIZED()
    }
    const result = await context.auth.signIn(input.email, input.password)
    if (!result.ok || !isAuthorizedAdminEmail(result.user.email, context.config.adminEmail)) {
      if (result.ok) {
        await context.auth.signOut()
      }
      throw errors.UNAUTHORIZED()
    }
    return { ok: true as const, email: result.user.email }
  }),
  logout: os.auth.logout.use(rateLimited("default")).handler(async ({ context }) => {
    await context.auth.signOut()
    return { ok: true as const }
  }),
}

export const router = os.router({ health, auth })

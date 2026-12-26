import { implement } from "@orpc/server"

import { checkHealth } from "@/modules/health/server"
import type { Context } from "./context"
import { contract } from "./contract"
import type { RateLimitPolicy } from "./rate-limit"

const os = implement(contract).$context<Context>()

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

const health = {
  check: os.health.check.use(rateLimited("default")).handler(async ({ context }) => {
    return checkHealth(context.healthProbe, context.now())
  }),
}

export const router = os.router({ health })

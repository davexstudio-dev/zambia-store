import { describe, expect, it } from "vitest"

import {
  createMemoryRateLimiter,
  createRateLimiters,
  RATE_LIMIT_POLICIES,
  type RateLimitPolicy,
} from "@/server/rate-limit"

describe("politiques nommées de limitation (mémoire)", () => {
  const cases: Array<[RateLimitPolicy, number, number]> = [
    ["default", 30, 60],
    ["submission", 5, 600],
    ["login", 5, 900],
    ["mail-destinataire", 3, 86_400],
  ]

  for (const [policy, max, windowSeconds] of cases) {
    it(`applique ${policy} (${max} / ${windowSeconds}s) avec horloge figée`, async () => {
      let t = 5_000
      const limiters = createRateLimiters({ now: () => t })
      expect(RATE_LIMIT_POLICIES[policy]).toEqual({ max, windowSeconds })

      for (let i = 0; i < max; i += 1) {
        expect((await limiters[policy].limit("c1")).success).toBe(true)
      }

      const refused = await limiters[policy].limit("c1")
      expect(refused.success).toBe(false)
      expect(refused.retryAfterSeconds).toBe(windowSeconds)

      t += windowSeconds * 1000
      expect((await limiters[policy].limit("c1")).success).toBe(true)
    })
  }

  it("préfixe les clés par politique pour éviter les collisions", async () => {
    const shared = createMemoryRateLimiter({ max: 1, windowSeconds: 60 }, () => 0)
    const limiters = createRateLimiters({ backingLimiter: () => shared })

    expect((await limiters.login.limit("same")).success).toBe(true)
    expect((await limiters.submission.limit("same")).success).toBe(true)
    expect((await limiters.login.limit("same")).success).toBe(false)
  })
})

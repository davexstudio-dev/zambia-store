import { beforeEach, describe, expect, it } from "vitest"

import { clientKeyFrom, createMemoryContext, resetMemory } from "@/server/context"

describe("clientKeyFrom", () => {
  it("donne priorité à x-vercel-forwarded-for sur x-real-ip et x-forwarded-for", () => {
    const headers = new Headers({
      "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
      "x-real-ip": "198.51.100.2",
      "x-forwarded-for": "192.0.2.99",
    })
    expect(clientKeyFrom(headers)).toBe("203.0.113.10")
  })

  it("utilise x-real-ip avant x-forwarded-for", () => {
    const headers = new Headers({
      "x-real-ip": "198.51.100.2",
      "x-forwarded-for": "192.0.2.99",
    })
    expect(clientKeyFrom(headers)).toBe("198.51.100.2")
  })

  it("se replie sur x-forwarded-for puis anonymous", () => {
    expect(clientKeyFrom(new Headers({ "x-forwarded-for": " 192.0.2.99 , 10.0.0.1 " }))).toBe(
      "192.0.2.99",
    )
    expect(clientKeyFrom(new Headers())).toBe("anonymous")
  })

  it("empêche un x-forwarded-for forgé de contourner la limite login (5 / 15 min)", async () => {
    const ctx = createMemoryContext({ now: () => 0 })
    for (let i = 0; i < 5; i += 1) {
      const key = clientKeyFrom(
        new Headers({
          "x-vercel-forwarded-for": "203.0.113.42",
          "x-forwarded-for": `192.0.2.${i}`,
        }),
      )
      expect((await ctx.rateLimiters.login.limit(key)).success).toBe(true)
    }

    const spoofedKey = clientKeyFrom(
      new Headers({
        "x-vercel-forwarded-for": "203.0.113.42",
        "x-forwarded-for": "198.51.100.250",
      }),
    )
    const refused = await ctx.rateLimiters.login.limit(spoofedKey)
    expect(refused.success).toBe(false)
    expect(refused.retryAfterSeconds).toBe(900)
  })
})

describe("contexte mémoire et singletons", () => {
  beforeEach(() => {
    resetMemory()
  })

  it("partage mail et stockage entre contextes partagés et resetMemory les vide", async () => {
    const c1 = createMemoryContext({ shared: true })
    const c2 = createMemoryContext({ shared: true })
    expect(c1.storage).toBe(c2.storage)

    await c1.mail.send({ to: "a@example.com", subject: "S", html: "h", text: "t" })
    expect(c2.mail.sent).toHaveLength(1)

    resetMemory()
    expect(c2.mail.sent).toHaveLength(0)
  })

  it("simule un échec d'envoi sur le port mail mémoire", async () => {
    const ctx = createMemoryContext()
    ctx.mail.setFailure(new Error("Resend indisponible"))
    await expect(
      ctx.mail.send({ to: "a@example.com", subject: "S", html: "h", text: "t" }),
    ).rejects.toThrow("Resend indisponible")
    expect(ctx.mail.sent).toHaveLength(0)
  })
})

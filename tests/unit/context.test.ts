import { beforeEach, describe, expect, it } from "vitest"

import { clientKeyFrom, createMemoryContext, proxyTrust, resetMemory } from "@/server/context"

describe("clientKeyFrom", () => {
  it("sur Vercel, donne priorité à x-vercel-forwarded-for et ignore x-forwarded-for", () => {
    const headers = new Headers({
      "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
      "x-real-ip": "198.51.100.2",
      "x-forwarded-for": "192.0.2.99",
    })
    expect(clientKeyFrom(headers, "vercel")).toBe("203.0.113.10")
    expect(clientKeyFrom(new Headers({ "x-forwarded-for": "192.0.2.99" }), "vercel")).toBe(
      "anonymous",
    )
  })

  it("derrière un proxy de confiance, ignore l'en-tête propre à Vercel", () => {
    const headers = new Headers({
      "x-vercel-forwarded-for": "203.0.113.10",
      "x-real-ip": "198.51.100.2",
    })
    expect(clientKeyFrom(headers, "proxy")).toBe("198.51.100.2")
  })

  it("derrière un proxy de confiance, ne croit que l'adresse ajoutée par lui", () => {
    const appended = new Headers({ "x-forwarded-for": "192.0.2.99, 203.0.113.7" })
    expect(clientKeyFrom(appended, "proxy")).toBe("203.0.113.7")
  })

  it("sans proxy de confiance, ignore tous les en-têtes d'adresse", () => {
    const headers = new Headers()
    for (const name of ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]) {
      headers.set(name, "203.0.113.1")
    }
    expect(clientKeyFrom(headers, "none")).toBe("anonymous")
  })

  it("lit la confiance dans l'environnement : Vercel, variable explicite, sinon aucune", () => {
    expect(proxyTrust({ VERCEL: "1" })).toBe("vercel")
    expect(proxyTrust({ TRUSTED_PROXY: "1" })).toBe("proxy")
    expect(proxyTrust({ TRUSTED_PROXY: "0" })).toBe("none")
    expect(proxyTrust({})).toBe("none")
  })

  it("empêche un x-forwarded-for forgé de contourner la limite login (5 / 15 min)", async () => {
    const ctx = createMemoryContext({ now: () => 0 })
    for (let i = 0; i < 5; i += 1) {
      const key = clientKeyFrom(
        new Headers({
          "x-vercel-forwarded-for": "203.0.113.42",
          "x-forwarded-for": `192.0.2.${i}`,
        }),
        "vercel",
      )
      expect((await ctx.rateLimiters.login.limit(key)).success).toBe(true)
    }

    const spoofedKey = clientKeyFrom(
      new Headers({
        "x-vercel-forwarded-for": "203.0.113.42",
        "x-forwarded-for": "198.51.100.250",
      }),
      "vercel",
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

import { call } from "@orpc/server"
import { describe, expect, it } from "vitest"

import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { router } from "@/server/router"

describe("API oRPC d'authentification administrateur", () => {
  function setup() {
    const auth = createMemoryAuthPort([
      { email: "admin@example.com", password: "correct-password" },
      { email: "client@example.com", password: "correct-password" },
    ])
    let nowMs = 0
    const ctx = createMemoryContext({
      auth,
      now: () => nowMs,
      config: { adminEmail: "admin@example.com" },
    })
    return {
      auth,
      ctx,
      advance: (ms: number) => {
        nowMs += ms
      },
    }
  }

  it("refuse une mauvaise connexion et un compte non autorisé avec UNAUTHORIZED", async () => {
    const { ctx } = setup()

    await expect(
      call(router.auth.login, { email: "admin@example.com", password: "wrong" }, { context: ctx }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

    await expect(
      call(
        router.auth.login,
        { email: "client@example.com", password: "correct-password" },
        { context: ctx },
      ),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

    expect(await call(router.auth.session, undefined, { context: ctx })).toEqual({
      authenticated: false,
    })
  })

  it("connecte l'administrateur, expose la session et déconnecte", async () => {
    const { ctx } = setup()

    const loginRes = await call(
      router.auth.login,
      { email: "admin@example.com", password: "correct-password" },
      { context: ctx },
    )
    expect(loginRes).toEqual({ ok: true, email: "admin@example.com" })

    expect(await call(router.auth.session, undefined, { context: ctx })).toEqual({
      authenticated: true,
      email: "admin@example.com",
    })

    expect(await call(router.auth.logout, undefined, { context: ctx })).toEqual({ ok: true })
    expect(await call(router.auth.session, undefined, { context: ctx })).toEqual({
      authenticated: false,
    })
  })

  it("applique la politique login (5 tentatives / 15 min)", async () => {
    const { ctx, advance } = setup()

    for (let i = 0; i < 5; i += 1) {
      await expect(
        call(router.auth.login, { email: "admin@example.com", password: "bad" }, { context: ctx }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" })
    }

    await expect(
      call(
        router.auth.login,
        { email: "admin@example.com", password: "correct-password" },
        { context: ctx },
      ),
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
      data: { retryAfterSeconds: 900 },
    })

    advance(15 * 60 * 1000)
    const recovered = await call(
      router.auth.login,
      { email: "admin@example.com", password: "correct-password" },
      { context: ctx },
    )
    expect(recovered.ok).toBe(true)
  })
})

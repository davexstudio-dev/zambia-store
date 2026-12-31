import { call } from "@orpc/server"
import { describe, expect, it } from "vitest"

import { listAuditLogs } from "@/modules/audit/server"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { router } from "@/server/router"
import { ADMIN, setupWorld, type World } from "./helpers"

const OTHER = "autre@example.com"
const NEW_PASSWORD = "un-nouveau-mot-de-passe"

function visitor(world: World) {
  const auth = createMemoryAuthPort([
    { email: ADMIN, password: "ancien-mot-de-passe" },
    { email: OTHER, password: "ancien-mot-de-passe" },
  ])
  const context = createMemoryContext({
    auth,
    db: world.db,
    config: { adminEmail: ADMIN, siteUrl: "https://boutique.example" },
  })
  return { auth, context }
}

async function withWorld(run: (world: World) => Promise<void>) {
  const world = await setupWorld()
  try {
    await run(world)
  } finally {
    await world.client.close()
  }
}

describe("demande de réinitialisation", () => {
  it("répond de la même façon pour tout e-mail et n'écrit qu'à l'administrateur", () =>
    withWorld(async (world) => {
      const { auth, context } = visitor(world)
      const ask = (email: string) => call(router.auth.requestPasswordReset, { email }, { context })

      expect(await ask(OTHER)).toEqual({ ok: true })
      expect(await ask("inconnu@example.com")).toEqual({ ok: true })
      expect(auth.sentResets).toEqual([])
      expect(await ask("ADMIN@example.com")).toEqual({ ok: true })
      expect(auth.sentResets).toEqual([
        {
          email: "ADMIN@example.com",
          redirectTo: "https://boutique.example/admin/reinitialiser-mot-de-passe",
        },
      ])
    }))

  it("limite le débit de la même façon, que le compte existe ou non", () =>
    withWorld(async (world) => {
      for (const email of [ADMIN, "inconnu@example.com"]) {
        const { context } = visitor(world)
        const ask = () => call(router.auth.requestPasswordReset, { email }, { context })
        for (let i = 0; i < 3; i += 1) await ask()
        await expect(ask()).rejects.toMatchObject({ code: "RATE_LIMITED" })
      }
    }))

  it("refuse une adresse mal formée", () =>
    withWorld(async (world) => {
      const { context } = visitor(world)
      await expect(
        call(router.auth.requestPasswordReset, { email: "pas-une-adresse" }, { context }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" })
    }))
})

describe("nouveau mot de passe", () => {
  it("change celui de l'administrateur, ferme la session et le journalise sans secret", () =>
    withWorld(async (world) => {
      const { auth, context } = visitor(world)
      const tokens = auth.issueRecovery(ADMIN)

      expect(
        await call(router.auth.resetPassword, { ...tokens, password: NEW_PASSWORD }, { context }),
      ).toEqual({ ok: true })
      expect(await auth.getSession()).toBeNull()
      expect((await auth.signIn(ADMIN, NEW_PASSWORD)).ok).toBe(true)

      const logs = JSON.stringify(await listAuditLogs(world.db))
      expect(logs).toContain("auth.password_reset")
      for (const secret of [tokens.accessToken, tokens.refreshToken, NEW_PASSWORD]) {
        expect(logs).not.toContain(secret)
      }
    }))

  it("refuse un jeton inconnu, déjà utilisé, ou celui d'un autre compte", () =>
    withWorld(async (world) => {
      const { auth, context } = visitor(world)
      const reset = (tokens: { accessToken: string; refreshToken: string }) =>
        call(router.auth.resetPassword, { ...tokens, password: NEW_PASSWORD }, { context })

      await expect(reset({ accessToken: "faux", refreshToken: "faux" })).rejects.toMatchObject({
        code: "UNAUTHORIZED",
      })
      await expect(reset(auth.issueRecovery(OTHER))).rejects.toMatchObject({
        code: "UNAUTHORIZED",
      })
      expect((await auth.signIn(OTHER, "ancien-mot-de-passe")).ok).toBe(true)
      const tokens = auth.issueRecovery(ADMIN)
      await reset(tokens)
      await expect(reset(tokens)).rejects.toMatchObject({ code: "UNAUTHORIZED" })
    }))

  it("impose 12 à 72 caractères et signale un mot de passe refusé", () =>
    withWorld(async (world) => {
      const { auth, context } = visitor(world)
      const reset = (password: string) =>
        call(router.auth.resetPassword, { ...auth.issueRecovery(ADMIN), password }, { context })

      await expect(reset("12345678")).rejects.toMatchObject({ code: "BAD_REQUEST" })
      await expect(reset("x".repeat(11))).rejects.toMatchObject({ code: "BAD_REQUEST" })
      await expect(reset("x".repeat(73))).rejects.toMatchObject({ code: "BAD_REQUEST" })
      // Supabase refuse de reprendre le mot de passe actuel.
      await expect(reset("ancien-mot-de-passe")).rejects.toMatchObject({ code: "CONFLICT" })
      // Les bornes exactes (12 et 72 caractères) sont acceptées.
      expect(await reset("a".repeat(12))).toEqual({ ok: true })
      expect(await reset("b".repeat(72))).toEqual({ ok: true })
    }))
})

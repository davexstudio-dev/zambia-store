import { PGlite } from "@electric-sql/pglite"
import { call } from "@orpc/server"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { listAuditLogs } from "@/modules/audit/server"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { router } from "@/server/router"

describe("API oRPC couleurs et appellations (PGlite)", { timeout: 30_000 }, () => {
  async function setup() {
    const client = new PGlite()
    const db = drizzle(client, { schema })
    await migrate(db, { migrationsFolder: "drizzle" })

    const auth = createMemoryAuthPort([
      { email: "admin@example.com", password: "correct-password" },
    ])
    const nowMs = Date.parse("2026-12-26T20:00:00.000Z")
    const adminCtx = createMemoryContext({
      db,
      auth,
      now: () => nowMs,
      config: { adminEmail: "admin@example.com" },
    })
    const publicCtx = createMemoryContext({
      db,
      auth: createMemoryAuthPort(),
      now: () => nowMs,
      config: { adminEmail: "admin@example.com" },
    })

    return { client, db, auth, adminCtx, publicCtx }
  }

  it("refuse les opérations d'administration sans session", async () => {
    const { client, publicCtx } = await setup()
    try {
      await expect(
        call(
          router.colors.adminCreate,
          { hex: "#B3261E", labels: { fr: "Rouge turc", en: "Turkish red" } },
          { context: publicCtx },
        ),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

      await expect(
        call(router.colors.adminList, undefined, { context: publicCtx }),
      ).rejects.toMatchObject({
        code: "UNAUTHORIZED",
        status: 401,
      })
    } finally {
      await client.close()
    }
  })

  it("masque les appellations non validées, trace l'historique et l'audit", async () => {
    const { client, db, auth, adminCtx, publicCtx } = await setup()
    try {
      await auth.signIn("admin@example.com", "correct-password")

      const created = await call(
        router.colors.adminCreate,
        { hex: "#b3261e", labels: { fr: "Rouge turc", en: "Turkish red" } },
        { context: adminCtx },
      )
      expect(created.hex).toBe("#B3261E")

      // Tant qu'elles sont "proposee", rien n'apparaît côté public.
      expect(
        await call(router.colors.listPublic, { locale: "fr" }, { context: publicCtx }),
      ).toEqual([])
      expect(
        await call(router.colors.listPublic, { locale: "en" }, { context: publicCtx }),
      ).toEqual([])

      // Valider uniquement le français.
      await call(
        router.colors.adminSetLabelStatus,
        { colorId: created.id, locale: "fr", status: "validee" },
        { context: adminCtx },
      )
      const publicFr = await call(
        router.colors.listPublic,
        { locale: "fr" },
        { context: publicCtx },
      )
      expect(publicFr).toEqual([{ id: created.id, hex: "#B3261E", label: "Rouge turc" }])
      expect(
        await call(router.colors.listPublic, { locale: "en" }, { context: publicCtx }),
      ).toEqual([])

      // Modifier l'appellation FR la renvoie en validation -> invisible publiquement.
      await call(
        router.colors.adminUpdateLabel,
        { colorId: created.id, locale: "fr", label: "Rouge carmin" },
        { context: adminCtx },
      )
      expect(
        await call(router.colors.listPublic, { locale: "fr" }, { context: publicCtx }),
      ).toEqual([])

      // Re-valider puis retirer.
      await call(
        router.colors.adminSetLabelStatus,
        { colorId: created.id, locale: "fr", status: "validee" },
        { context: adminCtx },
      )
      expect(
        (await call(router.colors.listPublic, { locale: "fr" }, { context: publicCtx }))[0]?.label,
      ).toBe("Rouge carmin")

      await call(
        router.colors.adminSetLabelStatus,
        { colorId: created.id, locale: "fr", status: "retiree" },
        { context: adminCtx },
      )
      expect(
        await call(router.colors.listPublic, { locale: "fr" }, { context: publicCtx }),
      ).toEqual([])

      // Vérifier l'historique et le journal d'audit.
      const adminList = await call(router.colors.adminList, undefined, { context: adminCtx })
      expect(adminList).toHaveLength(1)
      expect(adminList[0]?.history.length).toBeGreaterThanOrEqual(4)

      const logs = await listAuditLogs(db)
      expect(logs.length).toBeGreaterThanOrEqual(5)
    } finally {
      await client.close()
    }
  })
})

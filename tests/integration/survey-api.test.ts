import { PGlite } from "@electric-sql/pglite"
import { call } from "@orpc/server"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { router } from "@/server/router"

describe("API oRPC étude de consommation (PGlite)", () => {
  async function setup() {
    const client = new PGlite()
    const db = drizzle(client, { schema })
    await migrate(db, { migrationsFolder: "drizzle" })
    const nowMs = Date.parse("2026-12-26T22:10:00.000Z")
    const auth = createMemoryAuthPort([
      { email: "admin@example.com", password: "correct-password" },
    ])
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
    return { client, auth, adminCtx, publicCtx }
  }

  it("accepte une réponse sans occasion et refuse une réponse vide", async () => {
    const { client, auth, adminCtx, publicCtx } = await setup()
    try {
      await call(router.survey.submit, { preferredCut: "oversize" }, { context: publicCtx })
      await expect(
        call(router.survey.submit, { orderNumber: "ZB-2026-0001" }, { context: publicCtx }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST", status: 400 })

      await auth.signIn("admin@example.com", "correct-password")
      const summary = await call(router.survey.adminSummary, undefined, { context: adminCtx })
      expect(summary.total).toBe(1)
      expect(summary.byOccasion.non_specifie).toBe(1)
    } finally {
      await client.close()
    }
  })

  it("enregistre une réponse anonyme et agrège les résultats côté admin", async () => {
    const { client, auth, adminCtx, publicCtx } = await setup()
    try {
      await call(
        router.survey.submit,
        {
          occasion: "cadeau",
          preferredCut: "oversize",
          budgetBand: "10k_15k",
          discoveryChannel: "instagram",
        },
        { context: publicCtx },
      )
      await call(router.survey.submit, { occasion: "quotidien" }, { context: publicCtx })
      await call(router.survey.submit, { occasion: "cadeau" }, { context: publicCtx })

      await expect(
        call(router.survey.adminSummary, undefined, { context: publicCtx }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

      await auth.signIn("admin@example.com", "correct-password")
      const summary = await call(router.survey.adminSummary, undefined, { context: adminCtx })
      expect(summary.total).toBe(3)
      expect(summary.byOccasion.cadeau).toBe(2)
      expect(summary.byOccasion.quotidien).toBe(1)
    } finally {
      await client.close()
    }
  })
})

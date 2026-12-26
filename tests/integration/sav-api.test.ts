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

describe("API oRPC SAV (PGlite)", { timeout: 30_000 }, () => {
  async function setup() {
    const client = new PGlite()
    const db = drizzle(client, { schema })
    await migrate(db, { migrationsFolder: "drizzle" })

    const auth = createMemoryAuthPort([
      { email: "admin@example.com", password: "correct-password" },
    ])
    let nowMs = Date.parse("2026-12-26T20:00:00.000Z")
    const now = () => {
      nowMs += 1000
      return nowMs
    }
    const adminCtx = createMemoryContext({
      db,
      auth,
      now,
      config: { adminEmail: "admin@example.com" },
    })
    const publicCtx = createMemoryContext({
      db,
      auth: createMemoryAuthPort(),
      now,
      config: { adminEmail: "admin@example.com" },
    })

    return { client, db, auth, adminCtx, publicCtx }
  }

  it("crée une demande, protège la consultation par code secret et gère le fil", async () => {
    const { client, db, auth, adminCtx, publicCtx } = await setup()
    try {
      const created = await call(
        router.sav.create,
        {
          subject: "Taille à échanger",
          message: "J'ai reçu une taille M au lieu de L.",
          orderNumber: "ZB-2026-0001",
          email: "cliente@example.com",
        },
        { context: publicCtx },
      )
      expect(created.savNumber).toMatch(/^SAV-2026-\d{4}$/)
      expect(created.trackingCode.length).toBeGreaterThanOrEqual(12)

      // Mauvais code refusé.
      await expect(
        call(
          router.sav.lookup,
          { savNumber: created.savNumber, trackingCode: "MAUVAIS-CODE" },
          { context: publicCtx },
        ),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

      // Bon code retourne le fil initial.
      const found = await call(
        router.sav.lookup,
        { savNumber: created.savNumber, trackingCode: created.trackingCode },
        { context: publicCtx },
      )
      expect(found.status).toBe("ouverte")
      expect(found.messages).toHaveLength(1)

      // La cliente peut répondre.
      const afterCustomerReply = await call(
        router.sav.reply,
        {
          savNumber: created.savNumber,
          trackingCode: created.trackingCode,
          body: "Je peux passer demain matin.",
        },
        { context: publicCtx },
      )
      expect(afterCustomerReply.messages).toHaveLength(2)

      // Garde admin : refus sans session.
      await expect(
        call(router.sav.adminList, undefined, { context: publicCtx }),
      ).rejects.toMatchObject({
        code: "UNAUTHORIZED",
        status: 401,
      })

      // Admin connecté : liste, réponse, transitions et audit.
      await auth.signIn("admin@example.com", "correct-password")
      const adminList = await call(router.sav.adminList, undefined, { context: adminCtx })
      expect(adminList).toHaveLength(1)

      await call(
        router.sav.adminReply,
        { id: created.id, body: "C'est noté, votre taille L est réservée." },
        { context: adminCtx },
      )
      const transitioned = await call(
        router.sav.adminTransition,
        { id: created.id, status: "en_cours" },
        { context: adminCtx },
      )
      expect(transitioned.status).toBe("en_cours")

      const resolved = await call(
        router.sav.adminTransition,
        { id: created.id, status: "resolue" },
        { context: adminCtx },
      )
      expect(resolved.status).toBe("resolue")

      // Transition invalide refusée (resolue -> ouverte).
      await expect(
        call(
          router.sav.adminTransition,
          { id: created.id, status: "ouverte" },
          { context: adminCtx },
        ),
      ).rejects.toMatchObject({ code: "CONFLICT", status: 409 })

      const logs = await listAuditLogs(db)
      expect(logs.length).toBeGreaterThanOrEqual(3)
    } finally {
      await client.close()
    }
  })

  it("applique la limitation de débit submission sur sav.create", async () => {
    const { client, publicCtx } = await setup()
    try {
      for (let i = 0; i < 5; i += 1) {
        await call(
          router.sav.create,
          { subject: `Demande ${i}`, message: "Message de test suffisamment long." },
          { context: publicCtx },
        )
      }
      await expect(
        call(
          router.sav.create,
          { subject: "Trop de demandes", message: "Cette sixième tentative doit échouer." },
          { context: publicCtx },
        ),
      ).rejects.toMatchObject({ code: "RATE_LIMITED", status: 429 })
    } finally {
      await client.close()
    }
  })
})

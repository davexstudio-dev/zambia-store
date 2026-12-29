import { call } from "@orpc/server"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { listAuditLogs } from "@/modules/audit/server"
import { seedDemoColors } from "@/modules/colors/seed"
import { router } from "@/server/router"
import { setupWorld } from "./helpers"

const WAVE = "+225 07 11 22 33 44"
const IBAN = "CI93 CI00 8011 1301 1342 9120 0589"

describe("coordonnées de paiement configurées au backoffice", () => {
  it("réserve la lecture et l'écriture à l'administrateur et valide chaque format", async () => {
    const world = await setupWorld()
    try {
      await expect(
        call(router.settings.adminPaymentList, undefined, { context: world.publicCtx() }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" })
      await expect(
        call(
          router.settings.adminPaymentSet,
          { id: "wave", value: WAVE },
          { context: world.publicCtx() },
        ),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" })
      for (const input of [
        { id: "wave" as const, value: "appelez-moi" },
        { id: "virement" as const, value: "0700000000" },
      ]) {
        await expect(
          call(router.settings.adminPaymentSet, input, { context: world.adminCtx }),
        ).rejects.toMatchObject({ code: "BAD_REQUEST" })
      }
    } finally {
      await world.client.close()
    }
  })

  it("chiffre au repos, masque en administration, journalise sans la valeur", async () => {
    const world = await setupWorld()
    try {
      const set = (id: "wave" | "virement", value: string) =>
        call(router.settings.adminPaymentSet, { id, value }, { context: world.adminCtx })
      await set("wave", WAVE)
      const list = await set("virement", IBAN)

      expect(list.find((m) => m.id === "wave")).toMatchObject({
        configured: true,
        maskedValue: "•••• 3344",
      })
      expect(list.find((m) => m.id === "mtn_momo")).toMatchObject({
        configured: false,
        maskedValue: null,
      })
      const stored = JSON.stringify(await world.db.select().from(schema.paymentSettings))
      const logs = JSON.stringify(await listAuditLogs(world.db))
      for (const secret of [WAVE, IBAN, "11 22 33", "07112233", "1342 9120"]) {
        expect(stored).not.toContain(secret)
        expect(logs).not.toContain(secret)
        expect(JSON.stringify(list)).not.toContain(secret)
      }
      expect(logs).toContain("payment_settings.updated")

      // La page de paiement, et elle seule, montre la valeur en clair.
      const order = await world.placeOrder()
      expect(order.paymentMethods.find((m) => m.id === "wave")).toMatchObject({
        value: WAVE,
        isDemo: false,
      })
      expect(order.paymentMethods.find((m) => m.id === "mtn_momo")?.isDemo).toBe(true)

      // Valeur vide : retour à la valeur de démonstration.
      await set("wave", "")
      const after = await world.placeOrder()
      expect(after.paymentMethods.find((m) => m.id === "wave")?.isDemo).toBe(true)
    } finally {
      await world.client.close()
    }
  })

  it("ne publie jamais une valeur illisible avec une autre clé", async () => {
    const world = await setupWorld()
    try {
      await call(
        router.settings.adminPaymentSet,
        { id: "wave", value: WAVE },
        { context: world.adminCtx },
      )
      const context = world.publicCtx()
      context.config.settingsEncryptionKey = "b".repeat(64)
      const order = await world.placeOrder()
      const seen = await call(
        router.orders.lookup,
        { orderNumber: order.orderNumber, trackingCode: order.trackingCode },
        { context },
      )
      expect(seen.paymentMethods.find((m) => m.id === "wave")?.isDemo).toBe(true)
    } finally {
      await world.client.close()
    }
  })
})

describe("tableau de bord", () => {
  it("compte les commandes par état, les preuves en attente, le SAV ouvert et les e-mails", async () => {
    const world = await setupWorld()
    try {
      await expect(
        call(router.dashboard.adminSummary, undefined, { context: world.publicCtx() }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" })

      const first = await world.placeOrder()
      await world.placeOrder()
      await world.uploadProof(first)
      await call(
        router.sav.create,
        { subject: "Taille", message: "Puis-je échanger la taille ?" },
        { context: world.publicCtx() },
      )
      await world.db.insert(schema.emailDeliveries).values({
        id: "failed-1",
        event: "order_received",
        recipientMasked: "a***@example.com",
        locale: "fr",
        status: "echoue",
        createdAtMs: world.clock.now,
        updatedAtMs: world.clock.now,
      })

      const summary = await call(router.dashboard.adminSummary, undefined, {
        context: world.adminCtx,
      })
      expect(summary).toMatchObject({
        orders: { recue: 2, validee: 0, en_suivi: 0, annulee: 0 },
        pendingProofs: 1,
        openSav: 1,
        failedEmails: 1,
        emailMode: "sandbox",
      })
    } finally {
      await world.client.close()
    }
  })
})

describe("filtres du catalogue", () => {
  it("réduit la liste par couleur, coupe, matière et prix, et trie par prix", async () => {
    const world = await setupWorld()
    try {
      const list = async (filters: Record<string, unknown> = {}) =>
        (
          await call(
            router.catalog.listPublic,
            { locale: "fr", ...filters },
            { context: world.publicCtx() },
          )
        ).map((p) => p.slug)
      const all = await list()
      expect(await list({ styleId: "polo" })).toEqual(["polo-uni"])
      expect(await list({ materialId: "coton_280" })).toEqual(["tee-oversize-epais"])
      expect(await list({ maxPriceFcfa: 9_000 })).toHaveLength(2)
      expect(await list({ sort: "price_asc" })).toEqual([
        "tee-uni-classique",
        "tee-col-v-leger",
        "polo-uni",
        "tee-oversize-epais",
      ])

      // Une couleur réservée à un modèle : le filtre ne garde que ceux qui la proposent.
      await seedDemoColors(world.db)
      const colors = await call(
        router.colors.listPublic,
        { locale: "fr" },
        { context: world.publicCtx() },
      )
      const [only, other] = colors
      if (!only || !other) throw new Error("palette de démo")
      const admin = await call(router.catalog.adminList, undefined, { context: world.adminCtx })
      const polo = admin.find((p) => p.slug === "polo-uni")
      if (!polo) throw new Error("polo de démo")
      await call(
        router.catalog.adminUpdate,
        { ...polo, colorIds: [only.id] },
        { context: world.adminCtx },
      )
      expect(await list({ colorId: only.id })).toHaveLength(all.length)
      expect(await list({ colorId: other.id })).not.toContain("polo-uni")

      // Le serveur refuse la couleur que le produit ne propose pas.
      await expect(
        world.placeOrder({
          lines: [
            {
              productId: polo.id,
              materialId: "pique_220",
              styleId: "polo",
              size: "M",
              quantity: 1,
              colorId: other.id,
            },
          ],
        }),
      ).rejects.toMatchObject({ code: "CONFLICT" })
    } finally {
      await world.client.close()
    }
  })
})

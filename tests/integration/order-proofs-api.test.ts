import { PGlite } from "@electric-sql/pglite"
import { call } from "@orpc/server"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { listAuditLogs } from "@/modules/audit/server"
import { seedDemoCatalog } from "@/modules/catalog/server"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { router } from "@/server/router"
import { createMemoryProofStoragePort } from "@/server/storage/proof-memory"

describe("API oRPC preuves, transitions et régénération de code (PGlite)", () => {
  async function setup() {
    const client = new PGlite()
    const db = drizzle(client, { schema })
    await migrate(db, { migrationsFolder: "drizzle" })
    const nowMs = Date.parse("2026-12-26T21:00:00.000Z")
    await seedDemoCatalog(db, nowMs)

    const proofStorage = createMemoryProofStoragePort()
    const auth = createMemoryAuthPort([
      { email: "admin@example.com", password: "correct-password" },
    ])
    const adminCtx = createMemoryContext({
      db,
      auth,
      proofStorage,
      now: () => nowMs,
      config: { adminEmail: "admin@example.com" },
    })
    const publicCtx = createMemoryContext({
      db,
      auth: createMemoryAuthPort(),
      proofStorage,
      now: () => nowMs,
      config: { adminEmail: "admin@example.com" },
    })

    const products = await call(router.catalog.listPublic, { locale: "fr" }, { context: publicCtx })
    const product = products.find((item) => item.slug === "tee-uni-classique")
    if (!product) throw new Error("Produit manquant")

    const order = await call(
      router.orders.create,
      {
        idempotencyKey: "proof-order-key-0001",
        customerName: "Awa Koné",
        customerPhone: "+2250700000000",
        deliveryAddress: "Cocody, Abidjan",
        locale: "fr",
        lines: [
          {
            productId: product.id,
            materialId: "coton_180",
            styleId: "classique",
            size: "M",
            quantity: 1,
          },
        ],
      },
      { context: publicCtx },
    )

    return { client, db, auth, proofStorage, adminCtx, publicCtx, order }
  }

  it("refuse SVG et supprime l'objet invalide du stockage", async () => {
    const { client, proofStorage, publicCtx, order } = await setup()
    try {
      const upload = await call(
        router.orders.requestProofUpload,
        { orderNumber: order.orderNumber, trackingCode: order.trackingCode },
        { context: publicCtx },
      )
      proofStorage.putObject(upload.objectKey, Buffer.from("<svg></svg>"))

      await expect(
        call(
          router.orders.confirmProofUpload,
          {
            orderNumber: order.orderNumber,
            trackingCode: order.trackingCode,
            objectKey: upload.objectKey,
          },
          { context: publicCtx },
        ),
      ).rejects.toMatchObject({ code: "CONFLICT", status: 409 })

      expect(await proofStorage.readObjectHeader(upload.objectKey)).toBeNull()
    } finally {
      await client.close()
    }
  })

  it("valide le cycle preuve rejetée -> acceptée -> en suivi et régénération du code", async () => {
    const { client, db, auth, proofStorage, adminCtx, publicCtx, order } = await setup()
    try {
      const upload1 = await call(
        router.orders.requestProofUpload,
        { orderNumber: order.orderNumber, trackingCode: order.trackingCode },
        { context: publicCtx },
      )
      proofStorage.putObject(upload1.objectKey, Buffer.from("%PDF-1.7 test"))

      const proof1 = await call(
        router.orders.confirmProofUpload,
        {
          orderNumber: order.orderNumber,
          trackingCode: order.trackingCode,
          objectKey: upload1.objectKey,
        },
        { context: publicCtx },
      )
      expect(proof1.status).toBe("en_attente")

      // Garde admin : refus sans session.
      await expect(
        call(router.orders.adminList, undefined, { context: publicCtx }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

      await auth.signIn("admin@example.com", "correct-password")

      // Rejet de la première preuve : la commande reste "recue".
      await call(
        router.orders.adminReviewProof,
        { proofId: proof1.id, decision: "rejetee", rejectionReason: "Image floue" },
        { context: adminCtx },
      )
      const afterReject = await call(
        router.orders.lookup,
        { orderNumber: order.orderNumber, trackingCode: order.trackingCode },
        { context: publicCtx },
      )
      expect(afterReject.status).toBe("recue")

      // Seconde preuve, acceptée : requise avant la validation.
      const upload2 = await call(
        router.orders.requestProofUpload,
        { orderNumber: order.orderNumber, trackingCode: order.trackingCode },
        { context: publicCtx },
      )
      proofStorage.putObject(upload2.objectKey, Buffer.from("%PDF-1.7 bis"))
      const proof2 = await call(
        router.orders.confirmProofUpload,
        {
          orderNumber: order.orderNumber,
          trackingCode: order.trackingCode,
          objectKey: upload2.objectKey,
        },
        { context: publicCtx },
      )
      await call(
        router.orders.adminReviewProof,
        { proofId: proof2.id, decision: "acceptee" },
        { context: adminCtx },
      )

      // Transition vers validee puis en_suivi avec transporteur.
      await call(
        router.orders.adminTransition,
        { id: order.id, status: "validee" },
        { context: adminCtx },
      )
      const shipped = await call(
        router.orders.adminTransition,
        {
          id: order.id,
          status: "en_suivi",
          carrier: "Livreur Abidjan",
          carrierTrackingNumber: "TRK-99",
          note: "Remis au coursier",
        },
        { context: adminCtx },
      )
      expect(shipped.status).toBe("en_suivi")

      // Transition invalide refusée (en_suivi -> annulee).
      await expect(
        call(
          router.orders.adminTransition,
          { id: order.id, status: "annulee" },
          { context: adminCtx },
        ),
      ).rejects.toMatchObject({ code: "CONFLICT", status: 409 })

      // Régénération du code de suivi : l'ancien cesse de fonctionner.
      const regenerated = await call(
        router.orders.adminRegenerateTrackingCode,
        { id: order.id },
        { context: adminCtx },
      )
      expect(regenerated.trackingCode).not.toBe(order.trackingCode)

      await expect(
        call(
          router.orders.lookup,
          { orderNumber: order.orderNumber, trackingCode: order.trackingCode },
          { context: publicCtx },
        ),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

      const withNewCode = await call(
        router.orders.lookup,
        { orderNumber: order.orderNumber, trackingCode: regenerated.trackingCode },
        { context: publicCtx },
      )
      expect(withNewCode.status).toBe("en_suivi")

      const logs = await listAuditLogs(db)
      expect(logs.length).toBeGreaterThanOrEqual(4)
    } finally {
      await client.close()
    }
  })
})

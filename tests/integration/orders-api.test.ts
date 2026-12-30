import { PGlite } from "@electric-sql/pglite"
import { call } from "@orpc/server"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { seedDemoCatalog } from "@/modules/catalog/server"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { router } from "@/server/router"

describe("API oRPC commandes (PGlite)", () => {
  async function setup() {
    const client = new PGlite()
    const db = drizzle(client, { schema })
    await migrate(db, { migrationsFolder: "drizzle" })
    const nowMs = Date.parse("2026-12-26T21:00:00.000Z")
    await seedDemoCatalog(db, nowMs)

    const products = await call(
      router.catalog.listPublic,
      { locale: "fr" },
      { context: createMemoryContext({ db, now: () => nowMs }) },
    )
    const product = products.find((item) => item.slug === "tee-uni-classique")
    if (!product) throw new Error("Produit de démo manquant")

    const publicCtx = createMemoryContext({
      db,
      auth: createMemoryAuthPort(),
      now: () => nowMs,
      config: { adminEmail: "admin@example.com" },
    })

    return { client, db, product, publicCtx }
  }

  it("recalcule le total côté serveur, garantit l'idempotence et fige l'instantané des prix", async () => {
    const { client, db, product, publicCtx } = await setup()
    try {
      const payload = {
        idempotencyKey: "idempotency-key-0001",
        customerName: "Awa Koné",
        customerPhone: "+2250700000000",
        deliveryAddress: "Cocody Angré, Abidjan",
        customerEmail: "awa@example.com",
        locale: "fr" as const,
        lines: [
          {
            productId: product.id,
            materialId: "coton_180",
            styleId: "classique",
            size: "L",
            quantity: 2,
          },
        ],
      }

      const first = await call(router.orders.create, payload, { context: publicCtx })
      expect(first.orderNumber).toMatch(/^ZB-2026-\d{4}$/)
      expect(first.trackingCode.length).toBeGreaterThanOrEqual(12)
      expect(first.status).toBe("recue")
      expect(first.totalFcfa).toBe(product.basePriceFcfa * 2)

      // Même clé d'idempotence : même commande, aucun doublon.
      const second = await call(router.orders.create, payload, { context: publicCtx })
      expect(second.id).toBe(first.id)
      expect(second.orderNumber).toBe(first.orderNumber)

      // Mauvais code refusé.
      await expect(
        call(
          router.orders.lookup,
          { orderNumber: first.orderNumber, trackingCode: "MAUVAIS-CODE" },
          { context: publicCtx },
        ),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

      // Modifier le prix du produit ne change pas la commande déjà validée.
      await db
        .update(schema.products)
        .set({ basePriceFcfa: 99_000 })
        .where(eq(schema.products.id, product.id))

      const found = await call(
        router.orders.lookup,
        { orderNumber: first.orderNumber, trackingCode: first.trackingCode },
        { context: publicCtx },
      )
      expect(found.totalFcfa).toBe(product.basePriceFcfa * 2)
      expect(found.lines).toHaveLength(1)
      expect(found.lines[0]?.unitPriceFcfa).toBe(product.basePriceFcfa)
    } finally {
      await client.close()
    }
  })

  it("recalcule chaque ligne d'une commande groupée avec sa matière et sa coupe", async () => {
    const { client, product, publicCtx } = await setup()
    try {
      const line = { productId: product.id, size: "L" }
      const created = await call(
        router.orders.create,
        {
          idempotencyKey: "idempotency-key-groupee",
          customerName: "Awa Koné",
          customerPhone: "+2250700000000",
          deliveryAddress: "Cocody Angré, Abidjan",
          locale: "fr" as const,
          lines: [
            { ...line, materialId: "coton_180", styleId: "classique", quantity: 2 },
            { ...line, materialId: "coton_240", styleId: "oversize", quantity: 3 },
          ],
        },
        { context: publicCtx },
      )
      // Démo : 8 500 en base, coton 240 +2 000, oversize +1 500.
      expect(created.lines.map((l) => [l.unitPriceFcfa, l.lineTotalFcfa])).toEqual([
        [8_500, 17_000],
        [12_000, 36_000],
      ])
      expect(created.totalFcfa).toBe(53_000)
    } finally {
      await client.close()
    }
  })

  it("limite la création de commandes via la politique submission", async () => {
    const { client, product, publicCtx } = await setup()
    try {
      for (let i = 0; i < 5; i += 1) {
        await call(
          router.orders.create,
          {
            idempotencyKey: `idempotency-limit-${i}`,
            customerName: "Client Test",
            customerPhone: "+2250700000000",
            deliveryAddress: "Plateau, Abidjan",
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
      }

      await expect(
        call(
          router.orders.create,
          {
            idempotencyKey: "idempotency-limit-5",
            customerName: "Client Test",
            customerPhone: "+2250700000000",
            deliveryAddress: "Plateau, Abidjan",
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
        ),
      ).rejects.toMatchObject({ code: "RATE_LIMITED", status: 429 })
    } finally {
      await client.close()
    }
  })
})

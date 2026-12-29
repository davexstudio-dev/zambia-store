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

describe("API oRPC catalogue et produits (PGlite)", () => {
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

  it("expose le grammage des matières et les photos du produit, locales au site seulement", async () => {
    const { client, db, auth, adminCtx, publicCtx } = await setup()
    try {
      await seedDemoCatalog(db, Date.parse("2026-12-26T20:00:00.000Z"))
      const read = (slug: string) =>
        call(router.catalog.getBySlug, { slug, locale: "fr" }, { context: publicCtx })
      const seeded = await read("tee-oversize-epais")
      expect(seeded.materials.map((m) => m.gsm)).toEqual([240, 280])
      expect(seeded.photos).toEqual({})

      await auth.signIn("admin@example.com", "correct-password")
      const input = {
        slug: "tee-photo",
        nameFr: "Tee Photo",
        nameEn: "Photo Tee",
        descriptionFr: "Coupe droite en coton.",
        descriptionEn: "Regular cotton cut.",
        category: "classique" as const,
        basePriceFcfa: 9_000,
        isPublished: true,
        materials: [
          { id: "coton_200", labelFr: "Coton", labelEn: "Cotton", supplementFcfa: 0, gsm: 200 },
        ],
        styles: [{ id: "classique", labelFr: "Classique", labelEn: "Classic", supplementFcfa: 0 }],
        sizes: ["M"],
        allowedCombinations: [{ materialId: "coton_200", styleId: "classique", size: "M" }],
      }
      await expect(
        call(
          router.catalog.adminCreate,
          { ...input, photos: { front: "https://exemple.test/a.jpg" } },
          { context: adminCtx },
        ),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" })

      const photos = { front: "/produits/tee-face.webp", side: "/produits/tee-cote.webp" }
      const created = await call(
        router.catalog.adminCreate,
        { ...input, photos },
        { context: adminCtx },
      )
      expect((await read("tee-photo")).photos).toEqual(photos)

      // Une modification qui ne parle pas des photos les conserve.
      await call(
        router.catalog.adminUpdate,
        { ...input, id: created.id, basePriceFcfa: 9_500 },
        { context: adminCtx },
      )
      expect((await read("tee-photo")).photos).toEqual(photos)
    } finally {
      await client.close()
    }
  })

  it("liste en une fois les produits publiés avec leurs options, sans les brouillons", async () => {
    const { client, db, publicCtx } = await setup()
    try {
      await seedDemoCatalog(db)
      const all = await call(router.catalog.listDetails, { locale: "en" }, { context: publicCtx })
      expect(all.length).toBeGreaterThan(0)
      expect(all.every((product) => product.sizes.length > 0)).toBe(true)
      await db.update(schema.products).set({ isPublished: false })
      expect(
        await call(router.catalog.listDetails, { locale: "en" }, { context: publicCtx }),
      ).toEqual([])
    } finally {
      await client.close()
    }
  })

  it("distingue un compte connecté non administrateur (FORBIDDEN)", async () => {
    const { client, auth, publicCtx } = await setup()
    try {
      auth.setSession({ id: "u1", email: "client@example.com" })
      await expect(
        call(router.catalog.adminList, undefined, { context: { ...publicCtx, auth } }),
      ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 })
    } finally {
      await client.close()
    }
  })

  it("refuse les opérations admin sans session", async () => {
    const { client, publicCtx } = await setup()
    try {
      await expect(
        call(router.catalog.adminList, undefined, { context: publicCtx }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })
    } finally {
      await client.close()
    }
  })

  it("gère création, publication, dépublication, filtrage, tri et graines idempotentes", async () => {
    const { client, db, auth, adminCtx, publicCtx } = await setup()
    try {
      // Graines idempotentes.
      await seedDemoCatalog(db, Date.parse("2026-12-26T20:00:00.000Z"))
      await seedDemoCatalog(db, Date.parse("2026-12-26T20:00:00.000Z"))
      const seeded = await call(
        router.catalog.listPublic,
        { locale: "fr", sort: "price_asc" },
        { context: publicCtx },
      )
      expect(seeded.length).toBeGreaterThanOrEqual(2)
      expect(seeded[0]?.isDemo).toBe(true)

      await auth.signIn("admin@example.com", "correct-password")

      const draft = await call(
        router.catalog.adminCreate,
        {
          slug: "tee-studio",
          nameFr: "Tee Studio",
          nameEn: "Studio Tee",
          descriptionFr: "Coupe moderne en coton.",
          descriptionEn: "Modern cotton cut.",
          category: "oversize",
          basePriceFcfa: 15_000,
          isDemo: true,
          materials: [
            {
              id: "coton_240",
              labelFr: "Coton 240 g/m²",
              labelEn: "Cotton 240 gsm",
              supplementFcfa: 2_000,
            },
          ],
          styles: [{ id: "oversize", labelFr: "Oversize", labelEn: "Oversize", supplementFcfa: 0 }],
          sizes: ["M", "L"],
          allowedCombinations: [
            { materialId: "coton_240", styleId: "oversize", size: "M" },
            { materialId: "coton_240", styleId: "oversize", size: "L" },
          ],
        },
        { context: adminCtx },
      )

      // Brouillon invisible côté public.
      const beforePublish = await call(
        router.catalog.listPublic,
        { locale: "fr", category: "oversize" },
        { context: publicCtx },
      )
      expect(beforePublish.some((p) => p.slug === "tee-studio")).toBe(false)

      // Publier.
      await call(
        router.catalog.adminSetPublished,
        { id: draft.id, published: true },
        { context: adminCtx },
      )
      const afterPublish = await call(
        router.catalog.listPublic,
        { locale: "fr", category: "oversize" },
        { context: publicCtx },
      )
      expect(afterPublish.some((p) => p.slug === "tee-studio")).toBe(true)

      // Lire par slug.
      const detail = await call(
        router.catalog.getBySlug,
        { slug: "tee-studio", locale: "fr" },
        { context: publicCtx },
      )
      expect(detail.name).toBe("Tee Studio")

      // Dépublier.
      await call(
        router.catalog.adminSetPublished,
        { id: draft.id, published: false },
        { context: adminCtx },
      )
      await expect(
        call(
          router.catalog.getBySlug,
          { slug: "tee-studio", locale: "fr" },
          { context: publicCtx },
        ),
      ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 })

      const logs = await listAuditLogs(db)
      expect(logs.length).toBeGreaterThanOrEqual(3)
    } finally {
      await client.close()
    }
  })
})

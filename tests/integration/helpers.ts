import { PGlite } from "@electric-sql/pglite"
import { call } from "@orpc/server"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"

import * as schema from "@/db/schema"
import { seedDemoCatalog } from "@/modules/catalog/server"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { createMemoryMailPort } from "@/server/mail/memory"
import { router } from "@/server/router"
import { createMemoryProofStoragePort } from "@/server/storage/proof-memory"

export const NOW = Date.parse("2026-12-26T12:00:00.000Z")
export const DAY = 86_400_000
export const ADMIN = "admin@example.com"

/** Fresh in-memory database, ports and contexts with a controllable clock. */
export async function setupWorld() {
  const client = new PGlite()
  const db = drizzle(client, { schema })
  await migrate(db, { migrationsFolder: "drizzle" })
  await seedDemoCatalog(db, NOW)

  const clock = { now: NOW }
  const proofStorage = createMemoryProofStoragePort()
  const mail = createMemoryMailPort()
  const auth = createMemoryAuthPort([{ email: ADMIN, password: "correct-password" }])
  await auth.signIn(ADMIN, "correct-password")
  const shared = {
    db,
    proofStorage,
    mail,
    now: () => clock.now,
    config: {
      adminEmail: ADMIN,
      emailMode: "sandbox" as const,
      settingsEncryptionKey: "a".repeat(64),
    },
  }
  const adminCtx = createMemoryContext({ ...shared, auth })
  /** Each call gets its own limiter so that tests are not throttled. */
  const publicCtx = () => createMemoryContext({ ...shared, auth: createMemoryAuthPort() })

  const [product] = await call(
    router.catalog.listPublic,
    { locale: "fr" },
    { context: publicCtx() },
  )
  if (!product) throw new Error("Missing demo product")
  const full = await call(
    router.catalog.getBySlug,
    { slug: product.slug, locale: "fr" },
    { context: publicCtx() },
  )
  const combination = full.allowedCombinations[0]
  const size = full.sizes[0]
  if (!combination || !size) throw new Error("Missing demo combination")
  const colors = await call(router.colors.listPublic, { locale: "fr" }, { context: publicCtx() })

  const line = {
    productId: product.id,
    materialId: combination.materialId,
    styleId: combination.styleId,
    size,
    quantity: 1,
    ...(colors[0] ? { colorId: colors[0].id } : {}),
  }

  let keys = 0
  async function placeOrder(overrides: Record<string, unknown> = {}) {
    keys += 1
    return call(
      router.orders.create,
      {
        idempotencyKey: `test-order-key-${String(keys).padStart(4, "0")}`,
        customerName: "Awa Koné",
        customerPhone: "+2250700000000",
        deliveryAddress: "Cocody, Abidjan",
        customerEmail: "awa@example.com",
        locale: "fr" as const,
        lines: [line],
        ...overrides,
      },
      { context: publicCtx() },
    )
  }

  async function uploadProof(order: { orderNumber: string; trackingCode: string }) {
    const access = { orderNumber: order.orderNumber, trackingCode: order.trackingCode }
    const upload = await call(router.orders.requestProofUpload, access, { context: publicCtx() })
    proofStorage.putObject(upload.objectKey, Buffer.from("%PDF-1.7 test"))
    return call(
      router.orders.confirmProofUpload,
      { ...access, objectKey: upload.objectKey },
      { context: publicCtx() },
    )
  }

  return {
    client,
    db,
    clock,
    proofStorage,
    mail,
    auth,
    adminCtx,
    publicCtx,
    product: full,
    line,
    placeOrder,
    uploadProof,
  }
}

export type World = Awaited<ReturnType<typeof setupWorld>>

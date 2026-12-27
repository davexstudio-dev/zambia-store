import { call } from "@orpc/server"
import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { seedDemoCatalog } from "@/modules/catalog/server"
import { createMemoryContext } from "@/server/context"
import { router } from "@/server/router"
import { createSupabaseProofStoragePort } from "@/server/storage/proof-supabase"

/**
 * Runs against a real Supabase stack (`pnpm db:start`), local or in CI. Covers what the
 * in-memory database cannot: the public Data API, Storage and concurrent connections.
 * Refuses any address that is not loopback.
 */
const url = process.env.SUPABASE_TEST_URL
const publishableKey = process.env.SUPABASE_TEST_PUBLISHABLE_KEY
const secretKey = process.env.SUPABASE_TEST_SECRET_KEY
const databaseUrl = process.env.SUPABASE_TEST_DB_URL
const isLocal = (value: string | undefined) => !!value && /\/\/[^/]*127\.0\.0\.1:/.test(value)
const enabled = isLocal(url) && isLocal(databaseUrl) && !!publishableKey && !!secretKey

if (!enabled && process.env.E2E_REQUIRE_SUPABASE) {
  throw new Error("E2E_REQUIRE_SUPABASE is set but no local Supabase stack is configured")
}

describe.skipIf(!enabled)("local Supabase stack", () => {
  const client = postgres(databaseUrl ?? "", { prepare: false, max: 8, onnotice: () => {} })
  const db = drizzle(client, { schema })
  const storage = enabled
    ? createSupabaseProofStoragePort({ url: url ?? "", serviceRoleKey: secretKey ?? "" })
    : null

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "drizzle" })
    await seedDemoCatalog(db, Date.now())
  })
  afterAll(async () => {
    await client.end()
  })

  async function placeOrder(idempotencyKey: string) {
    const context = createMemoryContext({ db })
    const [product] = await call(router.catalog.listPublic, { locale: "fr" }, { context })
    if (!product) throw new Error("Missing demo product")
    const full = await call(
      router.catalog.getBySlug,
      { slug: product.slug, locale: "fr" },
      { context },
    )
    const [color] = await call(router.colors.listPublic, { locale: "fr" }, { context })
    const combination = full.allowedCombinations[0]
    return call(
      router.orders.create,
      {
        idempotencyKey,
        customerName: "Dummy Person",
        customerPhone: "0000000000",
        deliveryAddress: "Dummy Street",
        locale: "fr",
        lines: [
          {
            productId: product.id,
            materialId: combination?.materialId ?? "",
            styleId: combination?.styleId ?? "",
            size: full.sizes[0] ?? "",
            quantity: 1,
            ...(color ? { colorId: color.id } : {}),
          },
        ],
      },
      { context: createMemoryContext({ db }) },
    )
  }

  it("gives the public key no access to any table", async () => {
    await placeOrder(`rls-probe-${crypto.randomUUID()}`)
    const tables =
      await client`select tablename from pg_tables where schemaname = 'public' order by 1`
    for (const { tablename } of tables) {
      const headers = { apikey: publishableKey ?? "", "content-type": "application/json" }
      const read = await fetch(`${url}/rest/v1/${tablename}?select=*`, { headers })
      expect(read.status, `read ${tablename}`).toBeGreaterThanOrEqual(400)
    }
    const write = await fetch(`${url}/rest/v1/orders?status=eq.recue`, {
      method: "PATCH",
      headers: { apikey: publishableKey ?? "", "content-type": "application/json" },
      body: JSON.stringify({ status: "en_suivi" }),
    })
    expect(write.status).toBeGreaterThanOrEqual(400)
  })

  it("creates one order for concurrent requests carrying the same key", async () => {
    const key = `race-${crypto.randomUUID()}`
    const results = await Promise.all([placeOrder(key), placeOrder(key), placeOrder(key)])
    expect(new Set(results.map((r) => r.id)).size).toBe(1)
    expect(new Set(results.map((r) => r.trackingCode)).size).toBe(1)
  })

  it("stores a proof privately and serves it only through a signed address", async () => {
    if (!storage) return
    const upload = await storage.createSignedUploadUrl("adapter-test")
    const bytes = new TextEncoder().encode(`%PDF-1.7\n${"x".repeat(200)}`)
    const put = await fetch(upload.uploadUrl, {
      method: "PUT",
      headers: { "content-type": "application/pdf" },
      body: bytes,
    })
    expect(put.status).toBe(200)

    const stored = await storage.readObjectHeader(upload.objectKey)
    expect(stored?.sizeBytes).toBe(bytes.length)
    expect(stored?.header.subarray(0, 4).toString()).toBe("%PDF")

    const anonymous = await fetch(`${url}/storage/v1/object/payment-proofs/${upload.objectKey}`, {
      headers: { apikey: publishableKey ?? "" },
    })
    expect(anonymous.ok).toBe(false)
    const publicRoute = await fetch(
      `${url}/storage/v1/object/public/payment-proofs/${upload.objectKey}`,
    )
    expect(publicRoute.ok).toBe(false)

    const download = await storage.createSignedDownloadUrl(upload.objectKey)
    expect((await fetch(download ?? "")).status).toBe(200)

    await storage.deleteObject(upload.objectKey)
    expect(await storage.readObjectHeader(upload.objectKey)).toBeNull()
  })

  it("refuses an upload that the bucket limits forbid", async () => {
    if (!storage) return
    const upload = await storage.createSignedUploadUrl("adapter-test")
    const put = await fetch(upload.uploadUrl, {
      method: "PUT",
      headers: { "content-type": "image/svg+xml" },
      body: "<svg/>",
    })
    expect(put.ok).toBe(false)
  })
})

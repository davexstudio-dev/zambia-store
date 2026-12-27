import { PGlite } from "@electric-sql/pglite"
import { call } from "@orpc/server"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { seedDemoCatalog } from "@/modules/catalog/server"
import { enqueueJob, runDueJobs } from "@/modules/jobs/server"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { createMemoryMailPort } from "@/server/mail/memory"
import { router } from "@/server/router"
import { createMemoryProofStoragePort } from "@/server/storage/proof-memory"

const deps = {
  mail: createMemoryMailPort(),
  proofStorage: createMemoryProofStoragePort(),
  adminEmail: "admin@example.com",
  emailMode: "sandbox" as const,
  siteUrl: "http://localhost:3000",
}

describe("API oRPC jobs et paramètres métier (PGlite)", () => {
  async function setup() {
    const client = new PGlite()
    const db = drizzle(client, { schema })
    await migrate(db, { migrationsFolder: "drizzle" })
    const nowMs = Date.parse("2026-12-26T22:00:00.000Z")
    await seedDemoCatalog(db, nowMs)

    const auth = createMemoryAuthPort([
      { email: "admin@example.com", password: "correct-password" },
    ])
    const adminCtx = createMemoryContext({
      db,
      auth,
      now: () => nowMs,
      config: { adminEmail: "admin@example.com", cronSecret: "cron-secret-test" },
    })
    const publicCtx = createMemoryContext({
      db,
      auth: createMemoryAuthPort(),
      now: () => nowMs,
      config: { adminEmail: "admin@example.com", cronSecret: "cron-secret-test" },
    })

    const published = await call(
      router.catalog.listPublic,
      { locale: "fr" },
      { context: publicCtx },
    )
    const product = published.find((item) => item.slug === "tee-uni-classique")
    if (!product) throw new Error("Produit manquant")

    const order = await call(
      router.orders.create,
      {
        idempotencyKey: "job-order-1-idempotency-key",
        customerName: "Awa Koné",
        customerPhone: "+2250700000000",
        deliveryAddress: "Cocody, Abidjan",
        customerEmail: "awa@example.com",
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

    return { client, db, auth, adminCtx, publicCtx, order, nowMs }
  }

  it("expire une commande reçue impayée, jamais une commande en suivi, et anonymise", async () => {
    const { client, db, auth, adminCtx, order, nowMs } = await setup()
    try {
      // Idempotence de mise en file.
      const j1 = await enqueueJob(db, {
        type: "expire_order",
        payload: { orderId: order.id },
        idempotencyKey: `expire:${order.id}`,
        runAtMs: nowMs,
        nowMs,
      })
      const j2 = await enqueueJob(db, {
        type: "expire_order",
        payload: { orderId: order.id },
        idempotencyKey: `expire:${order.id}`,
        runAtMs: nowMs,
        nowMs,
      })
      expect(j2.id).toBe(j1.id)

      // Exécution : la commande passe à "annulee".
      await runDueJobs(db, {
        deps,
        nowMs,
      })
      const [expiredOrder] = await db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.id, order.id))
      expect(expiredOrder?.status).toBe("annulee")

      // Anonymisation d'une commande annulée.
      await enqueueJob(db, {
        type: "anonymize_order",
        payload: { orderId: order.id },
        idempotencyKey: `anon:${order.id}`,
        runAtMs: nowMs + 1000,
        nowMs,
      })
      await runDueJobs(db, {
        deps,
        nowMs: nowMs + 2000,
      })
      const [anonOrder] = await db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.id, order.id))
      expect(anonOrder?.customerName).toBe("Anonyme")
      expect(anonOrder?.customerEmail).toBeNull()

      // Une commande en_suivi n'est jamais expirée.
      await db
        .update(schema.orders)
        .set({ status: "en_suivi" })
        .where(eq(schema.orders.id, order.id))
      await enqueueJob(db, {
        type: "expire_order",
        payload: { orderId: order.id },
        idempotencyKey: `expire-shipped:${order.id}`,
        runAtMs: nowMs + 3000,
        nowMs,
      })
      await runDueJobs(db, {
        deps,
        nowMs: nowMs + 4000,
      })
      const [stillShipped] = await db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.id, order.id))
      expect(stillShipped?.status).toBe("en_suivi")

      // Paramètres admin : garde + modification.
      await auth.signIn("admin@example.com", "correct-password")
      const updated = await call(
        router.settings.adminUpdate,
        { key: "order_cancel_days", value: 14 },
        { context: adminCtx },
      )
      expect(updated.order_cancel_days).toBe(14)
    } finally {
      await client.close()
    }
  })

  it("gère reprise exponentielle, abandon, verrou périmé et relance admin", async () => {
    const { client, db, auth, adminCtx, publicCtx, nowMs } = await setup()
    try {
      const job = await enqueueJob(db, {
        type: "social_post_simulated",
        payload: { postId: "post-fail" },
        idempotencyKey: "retry-test-1-idempotency-key",
        runAtMs: nowMs,
        nowMs,
        maxAttempts: 2,
      })

      const failingHandler = async () => {
        throw new Error("Panne temporaire")
      }

      // Tentative 1 : passe en echouee avec backoff.
      await runDueJobs(db, {
        deps,
        nowMs,
        handlers: { social_post_simulated: failingHandler },
      })
      let [row] = await db.select().from(schema.jobs).where(eq(schema.jobs.id, job.id))
      expect(row?.status).toBe("echouee")
      expect(row?.attempts).toBe(1)

      // Tentative 2 après backoff : passe en abandonnee.
      await runDueJobs(db, {
        deps,
        nowMs: (row?.runAtMs ?? nowMs) + 1000,
        handlers: { social_post_simulated: failingHandler },
      })
      ;[row] = await db.select().from(schema.jobs).where(eq(schema.jobs.id, job.id))
      expect(row?.status).toBe("abandonnee")

      // Garde admin sur la relance.
      await expect(
        call(router.jobs.adminRetry, { id: job.id }, { context: publicCtx }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

      // Relance admin puis succès.
      await auth.signIn("admin@example.com", "correct-password")
      await call(router.jobs.adminRetry, { id: job.id }, { context: adminCtx })
      await runDueJobs(db, {
        deps,
        nowMs: nowMs + 10 * 60_000,
      })
      ;[row] = await db.select().from(schema.jobs).where(eq(schema.jobs.id, job.id))
      expect(row?.status).toBe("reussie")

      // Verrou périmé récupéré automatiquement.
      const stale = await enqueueJob(db, {
        type: "social_post_simulated",
        payload: { postId: "post-stale" },
        idempotencyKey: "stale-lock-1-idempotency-key",
        runAtMs: nowMs,
        nowMs,
      })
      await db
        .update(schema.jobs)
        .set({ status: "en_cours", lockedAtMs: nowMs - 20 * 60_000 })
        .where(eq(schema.jobs.id, stale.id))
      await runDueJobs(db, {
        deps,
        nowMs,
      })
      const [recovered] = await db.select().from(schema.jobs).where(eq(schema.jobs.id, stale.id))
      expect(recovered?.status).toBe("reussie")
    } finally {
      await client.close()
    }
  })
})

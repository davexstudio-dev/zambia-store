import { call } from "@orpc/server"
import { describe, expect, it } from "vitest"

import { getBlogPost, listBlogPosts, seedBlog } from "@/modules/content/server"
import { runDueJobs } from "@/modules/jobs/server"
import { router } from "@/server/router"
import { ADMIN, NOW, setupWorld, type World } from "./helpers"

const depsOf = (world: World) => ({
  mail: world.mail,
  proofStorage: world.proofStorage,
  adminEmail: ADMIN,
  emailMode: "sandbox" as const,
  siteUrl: "http://localhost:3000",
})

describe("blog stored in the database", () => {
  it("seeds both languages once and reads them by language", async () => {
    const world = await setupWorld()
    try {
      await seedBlog(world.db)
      await seedBlog(world.db)
      const fr = await listBlogPosts(world.db, "fr")
      expect(fr.map((post) => post.slug)).toEqual(
        expect.arrayContaining(["tee-shirts-unis", "classique-ou-oversize"]),
      )
      expect((await listBlogPosts(world.db, "en")).length).toBe(fr.length)
      expect((await getBlogPost(world.db, "classique-ou-oversize", "en"))?.title).toMatch(
        /oversize/i,
      )
      expect(await getBlogPost(world.db, "missing", "en")).toBeNull()
    } finally {
      await world.client.close()
    }
  })
})

describe("simulated social publication", () => {
  it("stays planned until the worker runs after its date", async () => {
    const world = await setupWorld()
    try {
      const planned = await call(
        router.social.adminSchedule,
        { message: "New oversize tee", scheduledAt: new Date(NOW + 60_000).toISOString() },
        { context: world.adminCtx },
      )
      expect(planned.status).toBe("planifiee")

      await runDueJobs(world.db, { deps: depsOf(world), nowMs: NOW })
      const [early] = await call(router.social.adminList, undefined, {
        context: world.adminCtx,
      })
      expect(early?.status).toBe("planifiee")

      await runDueJobs(world.db, { deps: depsOf(world), nowMs: NOW + 61_000 })
      const [done] = await call(router.social.adminList, undefined, { context: world.adminCtx })
      expect(done?.status).toBe("publiee_simulee")
    } finally {
      await world.client.close()
    }
  })

  it("is refused without an admin session", async () => {
    const world = await setupWorld()
    try {
      await expect(
        call(router.social.adminList, undefined, { context: world.publicCtx() }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" })
    } finally {
      await world.client.close()
    }
  })
})

describe("product editing", () => {
  it("updates a product, keeps its address and records the change", async () => {
    const world = await setupWorld()
    try {
      const [first] = await call(router.catalog.adminList, undefined, {
        context: world.adminCtx,
      })
      if (!first) throw new Error("seed missing")
      const { createdAt, updatedAt, ...current } = first
      const updated = await call(
        router.catalog.adminUpdate,
        { ...current, nameFr: "Nouveau nom", basePriceFcfa: 9_900 },
        { context: world.adminCtx },
      )
      expect(updated).toMatchObject({
        slug: first.slug,
        nameFr: "Nouveau nom",
        basePriceFcfa: 9_900,
      })
      await expect(
        call(router.catalog.adminUpdate, current, { context: world.publicCtx() }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" })
    } finally {
      await world.client.close()
    }
  })
})

describe("e-mail retry", () => {
  it("queues a failed delivery again and refuses one that was sent", async () => {
    const world = await setupWorld()
    try {
      await world.placeOrder()
      await runDueJobs(world.db, { deps: depsOf(world), nowMs: NOW })
      const list = () => call(router.emails.adminList, undefined, { context: world.adminCtx })
      const pending = (await list()).find((item) => item.status !== "envoye")
      const sent = (await list()).find((item) => item.status === "envoye")
      if (!pending || !sent) throw new Error("expected one sent and one unsent delivery")

      await expect(
        call(router.emails.adminRetry, { id: sent.id }, { context: world.adminCtx }),
      ).rejects.toMatchObject({ code: "CONFLICT" })
      expect(
        await call(router.emails.adminRetry, { id: pending.id }, { context: world.adminCtx }),
      ).toEqual({ queued: true })
      await expect(
        call(router.emails.adminRetry, { id: pending.id }, { context: world.publicCtx() }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" })
    } finally {
      await world.client.close()
    }
  })
})

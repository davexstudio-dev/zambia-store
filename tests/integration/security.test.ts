import { call } from "@orpc/server"
import { eq, sql } from "drizzle-orm"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { sanitizeJobError } from "@/modules/jobs/domain"
import { router } from "@/server/router"
import { setupWorld } from "./helpers"

describe("row level security", () => {
  it("is enabled on every public table, and a public role sees no row", async () => {
    const world = await setupWorld()
    try {
      await world.placeOrder()
      const tables = await world.client.query<{ relname: string; relrowsecurity: boolean }>(
        "select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'",
      )
      expect(tables.rows.length).toBeGreaterThanOrEqual(16)
      expect(tables.rows.filter((t) => !t.relrowsecurity)).toEqual([])

      await world.client.exec(
        "create role probe; grant usage on schema public to probe; grant select, update on all tables in schema public to probe; set role probe",
      )
      const read = await world.client.query("select * from orders")
      const write = await world.client.query("update orders set status = 'en_suivi'")
      expect(read.rows).toEqual([])
      expect(write.affectedRows).toBe(0)
    } finally {
      await world.client.close()
    }
  })
})

describe("order creation", () => {
  it("replays the same tracking code and refuses a different payload under the same key", async () => {
    const world = await setupWorld()
    try {
      const key = "replay-key-0123456789"
      const first = await world.placeOrder({ idempotencyKey: key })
      const replay = await world.placeOrder({ idempotencyKey: key })
      expect(replay.id).toBe(first.id)
      expect(replay.trackingCode).toBe(first.trackingCode)

      await expect(
        world.placeOrder({ idempotencyKey: key, deliveryAddress: "Plateau, Abidjan" }),
      ).rejects.toMatchObject({ code: "CONFLICT" })

      const [row] = await world.db.select().from(schema.orders)
      expect(row?.idempotencyKey).not.toContain(key)
    } finally {
      await world.client.close()
    }
  })

  it("bounds lines and quantities", async () => {
    const world = await setupWorld()
    try {
      await expect(
        world.placeOrder({ lines: [{ ...world.line, quantity: 1_000_000_000 }] }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" })
      await expect(
        world.placeOrder({ lines: Array.from({ length: 500 }, () => world.line) }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" })
    } finally {
      await world.client.close()
    }
  })

  it("numbers orders from a sequence, even after a deletion", async () => {
    const world = await setupWorld()
    try {
      const first = await world.placeOrder()
      await world.db.delete(schema.orders).where(eq(schema.orders.id, first.id))
      const second = await world.placeOrder()
      const third = await world.placeOrder()
      expect(new Set([first.orderNumber, second.orderNumber, third.orderNumber]).size).toBe(3)
    } finally {
      await world.client.close()
    }
  })

  it("resolves the colour label on the server and refuses an unknown colour", async () => {
    const world = await setupWorld()
    try {
      const created = await call(
        router.colors.adminCreate,
        { hex: "#112233", labels: { fr: "Bleu nuit", en: "Midnight" } },
        { context: world.adminCtx },
      )
      await call(
        router.colors.adminSetLabelStatus,
        { colorId: created.id, locale: "fr", status: "validee" },
        { context: world.adminCtx },
      )
      const order = await world.placeOrder({ lines: [{ ...world.line, colorId: created.id }] })
      expect(order.lines[0]?.colorLabel).toBe("Bleu nuit")
      await expect(
        world.placeOrder({ lines: [{ ...world.line, colorId: "nope" }] }),
      ).rejects.toMatchObject({ code: "CONFLICT" })
    } finally {
      await world.client.close()
    }
  })
})

describe("payment proof and status changes", () => {
  it("requires an accepted proof before validation and a carrier before shipping", async () => {
    const world = await setupWorld()
    try {
      const order = await world.placeOrder()
      const validate = () =>
        call(
          router.orders.adminTransition,
          { id: order.id, status: "validee" },
          { context: world.adminCtx },
        )
      await expect(validate()).rejects.toMatchObject({ code: "CONFLICT" })
      const proof = await world.uploadProof(order)
      await expect(validate()).rejects.toMatchObject({ code: "CONFLICT" })
      await call(
        router.orders.adminReviewProof,
        { proofId: proof.id, decision: "acceptee" },
        { context: world.adminCtx },
      )
      expect((await validate()).status).toBe("validee")
      await expect(
        call(
          router.orders.adminTransition,
          { id: order.id, status: "en_suivi" },
          { context: world.adminCtx },
        ),
      ).rejects.toMatchObject({ code: "CONFLICT" })
    } finally {
      await world.client.close()
    }
  })

  it("decides a proof only once", async () => {
    const world = await setupWorld()
    try {
      const order = await world.placeOrder()
      const proof = await world.uploadProof(order)
      const review = (decision: "acceptee" | "rejetee") =>
        call(
          router.orders.adminReviewProof,
          { proofId: proof.id, decision },
          { context: world.adminCtx },
        )
      const results = await Promise.allSettled([review("acceptee"), review("rejetee")])
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1)
    } finally {
      await world.client.close()
    }
  })

  it("binds object keys to their order, confirms idempotently and closes uploads", async () => {
    const world = await setupWorld()
    try {
      const mine = await world.placeOrder()
      const other = await world.placeOrder()
      const access = (o: typeof mine) => ({
        orderNumber: o.orderNumber,
        trackingCode: o.trackingCode,
      })
      const theirs = await call(router.orders.requestProofUpload, access(other), {
        context: world.publicCtx(),
      })
      world.proofStorage.putObject(theirs.objectKey, Buffer.from("<svg></svg>"))
      await expect(
        call(
          router.orders.confirmProofUpload,
          { ...access(mine), objectKey: theirs.objectKey },
          { context: world.publicCtx() },
        ),
      ).rejects.toMatchObject({ code: "NOT_FOUND" })
      expect(await world.proofStorage.readObjectHeader(theirs.objectKey)).not.toBeNull()

      const proof = await world.uploadProof(mine)
      const [row] = await world.db.select().from(schema.paymentProofs)
      const again = await call(
        router.orders.confirmProofUpload,
        { ...access(mine), objectKey: row?.objectKey ?? "" },
        { context: world.publicCtx() },
      )
      expect(again.id).toBe(proof.id)
      // A pending proof blocks further uploads.
      await expect(world.uploadProof(mine)).rejects.toMatchObject({ code: "CONFLICT" })

      await call(
        router.orders.adminTransition,
        { id: other.id, status: "annulee" },
        { context: world.adminCtx },
      )
      await expect(world.uploadProof(other)).rejects.toMatchObject({ code: "CONFLICT" })
    } finally {
      await world.client.close()
    }
  })

  it("gives the administrator a short-lived download address for a proof", async () => {
    const world = await setupWorld()
    try {
      const proof = await world.uploadProof(await world.placeOrder())
      const input = { proofId: proof.id }
      await expect(
        call(router.orders.adminProofUrl, input, { context: world.publicCtx() }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" })
      const { url } = await call(router.orders.adminProofUrl, input, { context: world.adminCtx })
      expect(url).toContain("proofs/")
    } finally {
      await world.client.close()
    }
  })

  it("leaves no partial order behind when a write fails", async () => {
    const world = await setupWorld()
    try {
      await world.db.execute(sql`drop table order_lines`)
      await expect(world.placeOrder()).rejects.toThrow()
      expect(await world.db.select().from(schema.orders)).toEqual([])
    } finally {
      await world.client.close()
    }
  })
})

describe("error sanitising", () => {
  it("masks e-mail addresses", () => {
    expect(sanitizeJobError("invalid recipient awa@example.com")).not.toContain("awa@")
  })
})

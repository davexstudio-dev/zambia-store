import { call } from "@orpc/server"
import { eq } from "drizzle-orm"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { router } from "@/server/router"
import { ADMIN, DAY, NOW, setupWorld, type World } from "./helpers"

const run = (world: World) => call(router.jobs.adminRunNow, undefined, { context: world.adminCtx })

const deliveries = (world: World) =>
  call(router.emails.adminList, undefined, { context: world.adminCtx })

describe("notifications wired to business events", () => {
  it("queues and delivers the order e-mails, once", async () => {
    const world = await setupWorld()
    try {
      const order = await world.placeOrder()
      await run(world)
      await run(world)

      expect(world.mail.sent.map((m) => m.to)).toEqual([ADMIN])
      expect((await deliveries(world)).map((d) => [d.event, d.status]).sort()).toEqual([
        ["admin_new_order", "envoye"],
        ["order_received", "non_envoye_sandbox"],
      ])
      expect(world.mail.sent[0]?.text).not.toContain(order.trackingCode)
    } finally {
      await world.client.close()
    }
  })

  it("retries a temporary failure without duplicating the delivery line", async () => {
    const world = await setupWorld()
    try {
      await world.placeOrder({ customerEmail: undefined })
      world.mail.setFailure(new Error("timeout while sending to admin@example.com"))
      await run(world)
      expect(await deliveries(world)).toMatchObject([{ status: "echoue" }])

      world.mail.setFailure(null)
      world.clock.now += 2 * 60_000
      await run(world)
      expect(await deliveries(world)).toMatchObject([{ status: "envoye" }])
      expect(world.mail.sent).toHaveLength(1)
    } finally {
      await world.client.close()
    }
  })

  it("notifies proof, review, validation, shipping and after-sales events", async () => {
    const world = await setupWorld()
    try {
      const order = await world.placeOrder()
      const proof = await world.uploadProof(order)
      const admin = { context: world.adminCtx }
      await call(router.orders.adminReviewProof, { proofId: proof.id, decision: "acceptee" }, admin)
      await call(router.orders.adminTransition, { id: order.id, status: "validee" }, admin)
      await call(
        router.orders.adminTransition,
        { id: order.id, status: "en_suivi", carrier: "Courier" },
        admin,
      )
      const sav = await call(
        router.sav.create,
        { subject: "Size", message: "Wrong size received", email: "awa@example.com" },
        { context: world.publicCtx() },
      )
      await call(router.sav.adminReply, { id: sav.id, body: "We are on it." }, admin)
      await run(world)

      expect((await deliveries(world)).map((d) => d.event).sort()).toEqual(
        [
          "admin_new_order",
          "admin_new_sav",
          "admin_proof_pending",
          "order_received",
          "order_shipped",
          "order_validated",
          "proof_accepted",
          "proof_received",
          "sav_reply",
        ].sort(),
      )
    } finally {
      await world.client.close()
    }
  })
})

describe("retention", () => {
  it("expires unpaid orders after the configured delay, with history and e-mail", async () => {
    const world = await setupWorld()
    try {
      const unpaid = await world.placeOrder()
      const paid = await world.placeOrder()
      await world.uploadProof(paid)
      await call(
        router.settings.adminUpdate,
        { key: "order_cancel_days", value: 3 },
        { context: world.adminCtx },
      )

      world.clock.now = NOW + 2 * DAY
      await run(world)
      expect((await status(world, unpaid.id))?.status).toBe("recue")

      world.clock.now = NOW + 4 * DAY
      await run(world)
      await run(world)
      expect((await status(world, unpaid.id))?.status).toBe("annulee")
      expect((await status(world, paid.id))?.status).toBe("recue")
      const history = await world.db.select().from(schema.orderStatusHistory)
      expect(history).toMatchObject([{ orderId: unpaid.id, toStatus: "annulee" }])
      expect((await deliveries(world)).map((d) => d.event)).toContain("order_cancelled")
    } finally {
      await world.client.close()
    }
  })

  it("anonymises a cancelled order, its notes, linked requests and proof files", async () => {
    const world = await setupWorld()
    try {
      const order = await world.placeOrder()
      const proof = await world.uploadProof(order)
      const admin = { context: world.adminCtx }
      await call(router.orders.adminReviewProof, { proofId: proof.id, decision: "rejetee" }, admin)
      await call(
        router.sav.create,
        {
          subject: "Question",
          message: "Where is my order?",
          orderNumber: order.orderNumber,
          email: "awa@example.com",
        },
        { context: world.publicCtx() },
      )
      await call(
        router.orders.adminTransition,
        { id: order.id, status: "annulee", note: "Customer called from +2250700000000" },
        admin,
      )
      const [stored] = await world.db.select().from(schema.paymentProofs)

      world.clock.now = NOW + 91 * DAY
      await run(world)
      await run(world)

      const row = await status(world, order.id)
      expect(row).toMatchObject({
        customerName: "Anonyme",
        customerEmail: null,
        shippingNote: null,
      })
      const [history] = await world.db.select().from(schema.orderStatusHistory)
      expect(history?.note).toBeNull()
      const [sav] = await world.db.select().from(schema.savRequests)
      expect(sav?.email).toBeNull()
      expect(await world.proofStorage.readObjectHeader(stored?.objectKey ?? "")).toBeNull()
    } finally {
      await world.client.close()
    }
  })
})

async function status(world: World, id: string) {
  const [row] = await world.db.select().from(schema.orders).where(eq(schema.orders.id, id))
  return row
}

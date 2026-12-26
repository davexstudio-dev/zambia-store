import { PGlite } from "@electric-sql/pglite"
import { call } from "@orpc/server"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { deliverTransactionalEmail } from "@/modules/emails/server"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { createMemoryContext } from "@/server/context"
import { createMemoryMailPort } from "@/server/mail/memory"
import { router } from "@/server/router"

describe("API oRPC et livraisons d'e-mails (PGlite)", () => {
  async function setup(emailMode: "sandbox" | "live" = "sandbox") {
    const client = new PGlite()
    const db = drizzle(client, { schema })
    await migrate(db, { migrationsFolder: "drizzle" })
    const nowMs = Date.parse("2026-12-26T22:00:00.000Z")
    const mail = createMemoryMailPort()
    const auth = createMemoryAuthPort([
      { email: "admin@example.com", password: "correct-password" },
    ])
    const adminCtx = createMemoryContext({
      db,
      auth,
      mail,
      now: () => nowMs,
      config: { adminEmail: "admin@example.com", emailMode },
    })
    const publicCtx = createMemoryContext({
      db,
      auth: createMemoryAuthPort(),
      mail,
      now: () => nowMs,
      config: { adminEmail: "admin@example.com", emailMode },
    })
    return { client, db, mail, auth, adminCtx, publicCtx, nowMs }
  }

  it("en mode sandbox, bloque les e-mails clientes et envoie seulement à l'administrateur", async () => {
    const { client, db, mail, auth, adminCtx, publicCtx, nowMs } = await setup("sandbox")
    try {
      const customerDelivery = await deliverTransactionalEmail(db, mail, {
        event: "order_received",
        recipientEmail: "cliente@example.com",
        isAdminRecipient: false,
        emailMode: "sandbox",
        locale: "fr",
        orderNumber: "ZB-2026-0001",
        trackingUrl: "https://zambia.example/fr/suivi?order=ZB-2026-0001",
        nowMs,
      })
      expect(customerDelivery.status).toBe("non_envoye_sandbox")
      expect(customerDelivery.recipientMasked).toBe("c***@example.com")
      expect(mail.sent).toHaveLength(0)

      const adminDelivery = await deliverTransactionalEmail(db, mail, {
        event: "admin_new_order",
        recipientEmail: "admin@example.com",
        isAdminRecipient: true,
        emailMode: "sandbox",
        locale: "fr",
        orderNumber: "ZB-2026-0001",
        trackingUrl: "https://zambia.example/admin/commandes",
        nowMs,
      })
      expect(adminDelivery.status).toBe("envoye")
      expect(mail.sent).toHaveLength(1)

      // Garde admin.
      await expect(
        call(router.emails.adminList, undefined, { context: publicCtx }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 })

      await auth.signIn("admin@example.com", "correct-password")
      const mode = await call(router.emails.adminMode, undefined, { context: adminCtx })
      expect(mode.mode).toBe("sandbox")
      const list = await call(router.emails.adminList, undefined, { context: adminCtx })
      expect(list).toHaveLength(2)
    } finally {
      await client.close()
    }
  })

  it("en mode live, envoie les e-mails clientes et trace les échecs", async () => {
    const { client, db, mail, nowMs } = await setup("live")
    try {
      const sent = await deliverTransactionalEmail(db, mail, {
        event: "order_shipped",
        recipientEmail: "awa@example.com",
        isAdminRecipient: false,
        emailMode: "live",
        locale: "fr",
        orderNumber: "ZB-2026-0002",
        trackingUrl: "https://zambia.example/fr/suivi?order=ZB-2026-0002",
        nowMs,
      })
      expect(sent.status).toBe("envoye")
      expect(mail.sent).toHaveLength(1)

      mail.setFailure(new Error("Bearer secret-api-key rejected"))
      const failed = await deliverTransactionalEmail(db, mail, {
        event: "proof_rejected",
        recipientEmail: "awa@example.com",
        isAdminRecipient: false,
        emailMode: "live",
        locale: "fr",
        orderNumber: "ZB-2026-0002",
        reason: "Photo floue",
        trackingUrl: "https://zambia.example/fr/suivi?order=ZB-2026-0002",
        nowMs,
      })
      expect(failed.status).toBe("echoue")
      expect(failed.lastError).not.toContain("secret-api-key")
    } finally {
      await client.close()
    }
  })
})

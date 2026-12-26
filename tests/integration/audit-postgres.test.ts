import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { listAuditLogs, recordAuditLog } from "@/modules/audit/server"

describe("journal d'audit Postgres (PGlite + migrations Drizzle)", { timeout: 30_000 }, () => {
  it("enregistre et relit les entrées sans données sensibles", async () => {
    const client = new PGlite()
    try {
      const db = drizzle(client, { schema })
      await migrate(db, { migrationsFolder: "drizzle" })

      await recordAuditLog(db, {
        action: "order.validated",
        entityType: "order",
        entityId: "ZB-2026-0001",
        actorEmail: "admin@example.com",
        details: {
          note: "Preuve acceptée",
          password: "must-not-be-stored",
          trackingCode: "SECRET-CODE",
        },
        nowMs: Date.parse("2026-12-26T20:00:00.000Z"),
      })

      const logs = await listAuditLogs(db)
      expect(logs).toHaveLength(1)
      expect(logs[0]?.action).toBe("order.validated")
      expect(logs[0]?.entityId).toBe("ZB-2026-0001")
      expect(logs[0]?.details).toEqual({ note: "Preuve acceptée" })
    } finally {
      await client.close()
    }
  })
})

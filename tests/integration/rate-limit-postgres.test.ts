import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { describe, expect, it } from "vitest"

import * as schema from "@/db/schema"
import { createPostgresRateLimiter, createRateLimiters } from "@/server/rate-limit"

describe("limiteur de débit Postgres (PGlite + migrations Drizzle)", { timeout: 30_000 }, () => {
  it("applique les migrations Drizzle et respecte le plafond et la fenêtre avec horloge figée", async () => {
    const client = new PGlite()
    try {
      const db = drizzle(client, { schema })
      await migrate(db, { migrationsFolder: "drizzle" })

      let t = 1_000_000
      const limiter = createPostgresRateLimiter(db, { max: 2, windowSeconds: 60 }, () => t)

      expect((await limiter.limit("login:203.0.113.1")).success).toBe(true)
      expect((await limiter.limit("login:203.0.113.1")).success).toBe(true)

      const blocked = await limiter.limit("login:203.0.113.1")
      expect(blocked.success).toBe(false)
      expect(blocked.retryAfterSeconds).toBe(60)

      // Un autre client reste autorisé.
      expect((await limiter.limit("login:203.0.113.2")).success).toBe(true)

      // Avance à moitié de la fenêtre : toujours bloqué, délai réduit à 30s.
      t += 30_000
      const stillBlocked = await limiter.limit("login:203.0.113.1")
      expect(stillBlocked.success).toBe(false)
      expect(stillBlocked.retryAfterSeconds).toBe(30)

      // Après la fenêtre : repart à zéro.
      t += 30_000
      expect((await limiter.limit("login:203.0.113.1")).success).toBe(true)
    } finally {
      await client.close()
    }
  })

  it("fonctionne via createRateLimiters avec des politiques préfixées distinctes", async () => {
    const client = new PGlite()
    try {
      const db = drizzle(client, { schema })
      await migrate(db, { migrationsFolder: "drizzle" })

      let t = 0
      const limiters = createRateLimiters({ db, now: () => t })

      for (let i = 0; i < 5; i += 1) {
        expect((await limiters.login.limit("ip-1")).success).toBe(true)
      }
      expect((await limiters.login.limit("ip-1")).success).toBe(false)
      // La politique submission reste indépendante.
      expect((await limiters.submission.limit("ip-1")).success).toBe(true)

      t += 15 * 60 * 1000
      expect((await limiters.login.limit("ip-1")).success).toBe(true)
    } finally {
      await client.close()
    }
  })
})

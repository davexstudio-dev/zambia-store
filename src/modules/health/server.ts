import "server-only"

import { sql } from "drizzle-orm"

import type { Database } from "@/db"
import { buildHealthReport, type DatabaseHealthStatus, type HealthReport } from "./domain"

export type HealthProbe = () => Promise<DatabaseHealthStatus>

export function createDatabaseHealthProbe(db: Pick<Database, "execute"> | null): HealthProbe {
  return async () => {
    if (!db) {
      return "unconfigured"
    }
    try {
      await db.execute(sql`select 1`)
      return "ok"
    } catch {
      return "error"
    }
  }
}

export async function checkHealth(probe: HealthProbe, nowMs: number): Promise<HealthReport> {
  const database = await probe()
  return buildHealthReport(database, nowMs)
}

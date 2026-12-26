/** Domaine pur de la vérification de santé (importable côté client). */
export type DatabaseHealthStatus = "ok" | "unconfigured" | "error"

export type HealthReport = {
  status: "ok" | "degraded"
  database: DatabaseHealthStatus
  time: string
}

export function buildHealthReport(database: DatabaseHealthStatus, nowMs: number): HealthReport {
  return {
    status: database === "error" ? "degraded" : "ok",
    database,
    time: new Date(nowMs).toISOString(),
  }
}

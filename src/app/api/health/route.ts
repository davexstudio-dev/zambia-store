import { NextResponse } from "next/server"

import { getDb } from "@/db"
import { checkHealth, createDatabaseHealthProbe } from "@/modules/health/server"

export async function GET() {
  const probe = createDatabaseHealthProbe(getDb())
  const report = await checkHealth(probe, Date.now())
  return NextResponse.json(report, {
    status: report.status === "ok" ? 200 : 503,
  })
}

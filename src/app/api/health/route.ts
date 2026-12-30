import { call } from "@orpc/server"
import { NextResponse } from "next/server"

import { createDatabaseHealthProbe } from "@/modules/health/server"
import { createSupabaseAuthPort } from "@/server/auth/supabase"
import { createServerContext } from "@/server/context"
import { apiError, localeFrom, withApiErrors } from "@/server/http"
import { router } from "@/server/router"
import { db, rateLimiters } from "@/server/runtime"

/** Plain HTTP address for uptime checks; the logic is `health.check`, rate limit included. */
export const GET = withApiErrors("health", async (request) => {
  const context = createServerContext(request.headers, {
    rateLimiters,
    auth: createSupabaseAuthPort(),
    db,
    healthProbe: createDatabaseHealthProbe(db),
  })
  try {
    const report = await call(router.health.check, undefined, { context })
    return NextResponse.json(report, { status: report.status === "ok" ? 200 : 503 })
  } catch (error) {
    if ((error as { code?: unknown }).code !== "RATE_LIMITED") throw error
    return apiError("rateLimited", localeFrom(request.headers))
  }
})

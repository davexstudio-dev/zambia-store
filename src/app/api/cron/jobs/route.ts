import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"

import { apiError, localeFrom, withApiErrors } from "@/server/http"
import { logError } from "@/server/log"
import { runJobsNow } from "@/server/runtime"

function isAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const actual = Buffer.from(header)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

export const GET = withApiErrors("cron", async (request) => {
  const locale = localeFrom(request.headers)
  if (!isAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return apiError("unauthorized", locale)
  }

  const result = await runJobsNow()
  if (!result) {
    logError("cron", new Error("database not configured"))
    return apiError("unavailable", locale)
  }
  return NextResponse.json(result, { status: 200 })
})

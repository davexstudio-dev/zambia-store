import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"

import { runJobsNow } from "@/server/runtime"

function isAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const actual = Buffer.from(header)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

export async function GET(request: Request) {
  if (!isAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 })
  }

  const result = await runJobsNow()
  if (!result) {
    return NextResponse.json({ error: "Base de données non configurée." }, { status: 503 })
  }
  return NextResponse.json(result, { status: 200 })
}

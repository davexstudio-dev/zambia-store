import { NextResponse } from "next/server"

import { getDb } from "@/db"
import { runDueJobs } from "@/modules/jobs/server"

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  const authHeader = request.headers.get("authorization")
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 })
  }

  const db = getDb()
  if (!db) {
    return NextResponse.json({ error: "Base de données non configurée." }, { status: 503 })
  }

  const result = await runDueJobs(db)
  return NextResponse.json(result, { status: 200 })
}

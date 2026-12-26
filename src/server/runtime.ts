import "server-only"

import { after } from "next/server"

import { getDb } from "@/db"
import { runDueJobs } from "@/modules/jobs/server"
import { readServerConfig } from "./config"
import { jobDepsFrom } from "./job-deps"
import { logError } from "./log"
import { resolveMailPort, unconfiguredMailPort } from "./mail/resend"
import { createRateLimiters } from "./rate-limit"
import { resolveProofStorage } from "./storage/resolve"

/** Production wiring shared by the route handlers. */
export const db = getDb()
export const rateLimiters = createRateLimiters({ db })
export const proofStorage = resolveProofStorage()
export const mail = resolveMailPort(process.env, unconfiguredMailPort)

export async function runJobsNow() {
  if (!db) return null
  return runDueJobs(db, {
    deps: jobDepsFrom({ mail, proofStorage, rateLimiters, config: readServerConfig() }),
  })
}

/** Runs the queue once the response has been sent. */
export function scheduleJobs(): void {
  after(async () => {
    try {
      await runJobsNow()
    } catch (error) {
      logError("jobs", error)
    }
  })
}

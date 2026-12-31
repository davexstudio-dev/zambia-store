import { eq, sql } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { rateLimits } from "@/db/schema"
import { type Clock, systemClock } from "../clock"

export type RateLimitDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select"
>

export type RateLimitResult = { success: boolean; retryAfterSeconds: number }

export interface RateLimiter {
  limit(key: string): Promise<RateLimitResult>
}

export type RateLimitOptions = { max: number; windowSeconds: number }

/** Politiques nommées de limitation de débit (clés préfixées par le nom de la politique). */
export const RATE_LIMIT_POLICIES = {
  default: { max: 30, windowSeconds: 60 },
  submission: { max: 5, windowSeconds: 10 * 60 },
  login: { max: 5, windowSeconds: 15 * 60 },
  // Par client et par adresse demandée, existante ou non.
  "password-reset": { max: 3, windowSeconds: 15 * 60 },
  "mail-destinataire": { max: 3, windowSeconds: 24 * 60 * 60 },
  // Per account or file number, whatever the address the attempts come from.
  target: { max: 20, windowSeconds: 15 * 60 },
} as const satisfies Record<string, RateLimitOptions>

export type RateLimitPolicy = keyof typeof RATE_LIMIT_POLICIES

export type RateLimiters = Record<RateLimitPolicy, RateLimiter>

/** Limiteur en mémoire (fenêtre fixe) avec horloge injectable. */
export function createMemoryRateLimiter(
  { max, windowSeconds }: RateLimitOptions,
  now: Clock = systemClock,
): RateLimiter {
  const hits = new Map<string, { count: number; resetAt: number }>()
  return {
    async limit(key) {
      const t = now()
      const entry = hits.get(key)
      if (!entry || entry.resetAt <= t) {
        hits.set(key, { count: 1, resetAt: t + windowSeconds * 1000 })
        return { success: true, retryAfterSeconds: 0 }
      }
      entry.count += 1
      if (entry.count > max) {
        return { success: false, retryAfterSeconds: Math.ceil((entry.resetAt - t) / 1000) }
      }
      return { success: true, retryAfterSeconds: 0 }
    },
  }
}

/**
 * Limiteur stocké dans Postgres (compatible Supabase et PGlite en test).
 * Fenêtre fixe atomique via `INSERT ... ON CONFLICT DO UPDATE`.
 */
export function createPostgresRateLimiter(
  db: RateLimitDatabase,
  { max, windowSeconds }: RateLimitOptions,
  now: Clock = systemClock,
): RateLimiter {
  const windowMs = windowSeconds * 1000

  return {
    async limit(key) {
      const t = now()
      const nextResetAt = t + windowMs

      const [row] = await db
        .insert(rateLimits)
        .values({ key, count: 1, resetAtMs: nextResetAt })
        .onConflictDoUpdate({
          target: rateLimits.key,
          set: {
            count: sql`CASE WHEN ${rateLimits.resetAtMs} <= ${t} THEN 1 ELSE ${rateLimits.count} + 1 END`,
            resetAtMs: sql`CASE WHEN ${rateLimits.resetAtMs} <= ${t} THEN ${nextResetAt} ELSE ${rateLimits.resetAtMs} END`,
          },
        })
        .returning()

      if (!row) {
        const [existing] = await db.select().from(rateLimits).where(eq(rateLimits.key, key))
        const retryAfterSeconds = existing
          ? Math.max(1, Math.ceil((existing.resetAtMs - t) / 1000))
          : windowSeconds
        return { success: false, retryAfterSeconds }
      }

      if (row.count > max) {
        return {
          success: false,
          retryAfterSeconds: Math.max(1, Math.ceil((row.resetAtMs - t) / 1000)),
        }
      }

      return { success: true, retryAfterSeconds: 0 }
    },
  }
}

/** Key of the `target` policy: the same record however the identifier is typed. */
export function targetKey(kind: "account" | "order" | "sav", id: string): string {
  return `${kind}:${id.trim().toLowerCase()}`
}

function prefixRateLimiter(policy: RateLimitPolicy, limiter: RateLimiter): RateLimiter {
  return {
    limit(key) {
      return limiter.limit(`${policy}:${key}`)
    },
  }
}

export type CreateRateLimitersOptions = {
  now?: Clock
  db?: RateLimitDatabase | null
  backingLimiter?: (policy: RateLimitPolicy, options: RateLimitOptions) => RateLimiter
}

/**
 * Construit le jeu complet de limiteurs nommés.
 * Utilise Postgres si `db` est fourni, sinon le limiteur en mémoire.
 */
export function createRateLimiters(options: CreateRateLimitersOptions = {}): RateLimiters {
  const now = options.now ?? systemClock
  const makeLimiter = (policy: RateLimitPolicy, policyOptions: RateLimitOptions): RateLimiter => {
    if (options.backingLimiter) {
      return options.backingLimiter(policy, policyOptions)
    }
    if (options.db) {
      return createPostgresRateLimiter(options.db, policyOptions, now)
    }
    return createMemoryRateLimiter(policyOptions, now)
  }

  return {
    default: prefixRateLimiter("default", makeLimiter("default", RATE_LIMIT_POLICIES.default)),
    submission: prefixRateLimiter(
      "submission",
      makeLimiter("submission", RATE_LIMIT_POLICIES.submission),
    ),
    login: prefixRateLimiter("login", makeLimiter("login", RATE_LIMIT_POLICIES.login)),
    "password-reset": prefixRateLimiter(
      "password-reset",
      makeLimiter("password-reset", RATE_LIMIT_POLICIES["password-reset"]),
    ),
    target: prefixRateLimiter("target", makeLimiter("target", RATE_LIMIT_POLICIES.target)),
    "mail-destinataire": prefixRateLimiter(
      "mail-destinataire",
      makeLimiter("mail-destinataire", RATE_LIMIT_POLICIES["mail-destinataire"]),
    ),
  }
}

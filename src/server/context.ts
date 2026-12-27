import type { ResponseHeadersPluginContext } from "@orpc/server/plugins"
import type { Db } from "@/db/types"
import { createDatabaseHealthProbe, type HealthProbe } from "@/modules/health/server"
import {
  createMemoryAuthPort,
  getMemoryAuthPort,
  type MemoryAuthPort,
  resetMemoryAuthPort,
} from "./auth/memory"
import type { AuthPort } from "./auth/types"
import { type Clock, systemClock } from "./clock"
import { readServerConfig, type ServerConfig } from "./config"
import {
  createMemoryMailPort,
  getMemoryMailPort,
  type MemoryMailPort,
  resetMemoryMailPort,
} from "./mail/memory"
import type { MailPort } from "./mail/types"
import { createRateLimiters, type RateLimiters } from "./rate-limit"
import { createMemoryStorage, getMemoryStorage, resetMemoryStorage } from "./storage/memory"
import {
  createMemoryProofStoragePort,
  getMemoryProofStoragePort,
  type MemoryProofStoragePort,
  resetMemoryProofStoragePort,
} from "./storage/proof-memory"
import type { ProofStoragePort } from "./storage/proof-port"
import type { StoragePort } from "./storage/types"

export type AppDatabase = Db

export type Context = ResponseHeadersPluginContext & {
  /**
   * Identifiant du client pour la limitation de débit (adresse IP si connue).
   * Sans en-tête d'adresse (dev/local), les clients partagent le compartiment "anonymous".
   * Sur Vercel, `x-vercel-forwarded-for` est injecté par l'infrastructure.
   */
  clientKey: string
  reqHeaders?: Headers
  resHeaders?: Headers
  now: Clock
  config: ServerConfig
  rateLimiters: RateLimiters
  storage: StoragePort
  proofStorage: ProofStoragePort
  mail: MailPort
  auth: AuthPort
  db: AppDatabase | null
  healthProbe: HealthProbe
  /** Runs due jobs once the response is sent (`after()` in the route handler). */
  scheduleJobs?: () => void
}

export type MemoryContext = Context & {
  mail: MemoryMailPort
  auth: MemoryAuthPort
  proofStorage: MemoryProofStoragePort
}

/**
 * Extrait la clé client depuis les en-têtes HTTP :
 * 1. `x-vercel-forwarded-for` (fiable sur Vercel)
 * 2. `x-real-ip`
 * 3. premier élément de `x-forwarded-for` (dernier recours, forgeable hors Vercel)
 * 4. `"anonymous"` si aucun en-tête n'est présent.
 */
export function clientKeyFrom(headers: Headers): string {
  const vercelIp = headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
  if (vercelIp) return vercelIp

  const realIp = headers.get("x-real-ip")?.trim()
  if (realIp) return realIp

  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  if (forwarded) return forwarded

  return "anonymous"
}

export type CreateMemoryContextOptions = {
  clientKey?: string
  reqHeaders?: Headers
  resHeaders?: Headers
  now?: Clock
  config?: Partial<ServerConfig>
  storage?: StoragePort
  proofStorage?: MemoryProofStoragePort
  mail?: MemoryMailPort
  auth?: MemoryAuthPort
  db?: AppDatabase | null
  rateLimiters?: RateLimiters
  healthProbe?: HealthProbe
  shared?: boolean
}

export function createMemoryContext(options: CreateMemoryContextOptions = {}): MemoryContext {
  const now = options.now ?? systemClock
  const storage = options.storage ?? (options.shared ? getMemoryStorage() : createMemoryStorage())
  const proofStorage =
    options.proofStorage ??
    (options.shared ? getMemoryProofStoragePort() : createMemoryProofStoragePort())
  const mail = options.mail ?? (options.shared ? getMemoryMailPort() : createMemoryMailPort())
  const auth = options.auth ?? (options.shared ? getMemoryAuthPort() : createMemoryAuthPort())
  const db = options.db ?? null
  const rateLimiters = options.rateLimiters ?? createRateLimiters({ now })
  const reqHeaders = options.reqHeaders ?? new Headers()

  return {
    clientKey: options.clientKey ?? clientKeyFrom(reqHeaders),
    reqHeaders,
    resHeaders: options.resHeaders,
    now,
    config: {
      adminEmail: options.config?.adminEmail,
      databaseUrl: options.config?.databaseUrl,
      cronSecret: options.config?.cronSecret,
      resendApiKey: options.config?.resendApiKey,
      emailFrom: options.config?.emailFrom,
      emailMode: options.config?.emailMode ?? "sandbox",
      siteUrl: options.config?.siteUrl ?? "http://localhost:3000",
      payment: options.config?.payment ?? {},
    },
    rateLimiters,
    storage,
    proofStorage,
    mail,
    auth,
    db,
    healthProbe: options.healthProbe ?? createDatabaseHealthProbe(null),
  }
}

export type ServerContextDeps = {
  rateLimiters: RateLimiters
  auth: AuthPort
  db?: AppDatabase | null
  storage?: StoragePort
  proofStorage?: ProofStoragePort
  mail?: MailPort
  now?: Clock
  config?: ServerConfig
  healthProbe?: HealthProbe
  scheduleJobs?: () => void
}

export function createServerContext(headers: Headers, deps: ServerContextDeps): Context {
  return {
    clientKey: clientKeyFrom(headers),
    reqHeaders: headers,
    now: deps.now ?? systemClock,
    config: deps.config ?? readServerConfig(),
    rateLimiters: deps.rateLimiters,
    storage: deps.storage ?? getMemoryStorage(),
    proofStorage: deps.proofStorage ?? getMemoryProofStoragePort(),
    mail: deps.mail ?? getMemoryMailPort(),
    auth: deps.auth,
    db: deps.db ?? null,
    healthProbe: deps.healthProbe ?? createDatabaseHealthProbe(null),
    scheduleJobs: deps.scheduleJobs,
  }
}

export function resetMemory(): void {
  resetMemoryStorage()
  resetMemoryProofStoragePort()
  resetMemoryMailPort()
  resetMemoryAuthPort()
}

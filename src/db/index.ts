import "server-only"

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import * as schema from "./schema"

export type Database = PostgresJsDatabase<typeof schema>

const DB_GLOBAL_KEY = Symbol.for("zambia.db")

type GlobalWithDb = typeof globalThis & {
  [DB_GLOBAL_KEY]?: Database
}

/**
 * Connexion Drizzle paresseuse : n'ouvre aucun socket à l'import,
 * ce qui permet au build Next.js et aux tests en mémoire de tourner sans DATABASE_URL.
 */
export function getDb(databaseUrl: string | undefined = process.env.DATABASE_URL): Database | null {
  if (!databaseUrl) {
    return null
  }
  const g = globalThis as GlobalWithDb
  if (!g[DB_GLOBAL_KEY]) {
    const client = postgres(databaseUrl, { prepare: false })
    g[DB_GLOBAL_KEY] = drizzle(client, { schema })
  }
  return g[DB_GLOBAL_KEY]
}

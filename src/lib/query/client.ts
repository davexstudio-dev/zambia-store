import { QueryClient, type QueryKey } from "@tanstack/react-query"

import { readErrorCode } from "@/lib/orpc-errors"

export const STALE_TIME = 30_000
export const CATALOG_STALE_TIME = 5 * 60_000
/** Must outlive the persisted copy, or restored entries would be collected at once. */
export const OFFLINE_MAX_AGE = 24 * 60 * 60_000

/** Public data, safe to keep on the device. Nothing else is ever persisted. */
const PERSISTED = new Set(["catalog.listDetails", "colors.listPublic"])

export function isPersistable(queryKey: QueryKey): boolean {
  const [path] = queryKey
  return Array.isArray(path) && PERSISTED.has(path.join("."))
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME,
        gcTime: OFFLINE_MAX_AGE,
        // A refusal from the server will not change on a second try.
        retry: (count, error) => !readErrorCode(error) && count < 1,
      },
      // Offline, a submission fails at once: it must never be replayed later on its own.
      mutations: { networkMode: "always" },
    },
  })
}

/** Back-office load failures: refused by the server, or never reached. */
export function loadErrorMessage(error: unknown, what: string, ofWhat: string): string | null {
  if (!error) return null
  return readErrorCode(error)
    ? `Impossible de charger ${what} (session ou base non configurée).`
    : `Erreur réseau lors du chargement ${ofWhat}.`
}

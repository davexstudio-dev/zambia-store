import "server-only"

import type { ProofStoragePort } from "./proof-port"
import { createSupabaseProofStoragePort } from "./proof-supabase"

function unavailable(): never {
  throw new Error("Proof storage is not configured.")
}

const unavailableProofStorage: ProofStoragePort = {
  createSignedUploadUrl: unavailable,
  readObjectHeader: unavailable,
  deleteObject: unavailable,
  createSignedDownloadUrl: unavailable,
}

/** Fails closed: without credentials, proof operations error instead of using memory. */
export function resolveProofStorage(
  env: Record<string, string | undefined> = process.env,
): ProofStoragePort {
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) return unavailableProofStorage
  return createSupabaseProofStoragePort({ url, serviceRoleKey })
}

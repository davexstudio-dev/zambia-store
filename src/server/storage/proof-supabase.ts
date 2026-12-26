import "server-only"

import { randomUUID } from "node:crypto"
import { createClient } from "@supabase/supabase-js"

import type { ProofStoragePort } from "./proof-port"

export const PROOF_BUCKET = "payment-proofs"

/** Lifetime of the address the administrator opens to read a proof. */
const DOWNLOAD_TTL_SECONDS = 300

export type SupabaseProofConfig = {
  url: string
  /** Server only: bypasses row level security. */
  serviceRoleKey: string
}

/**
 * Private Supabase Storage bucket. The browser uploads and downloads through short-lived
 * signed addresses; no storage policy opens the bucket to public roles.
 */
export function createSupabaseProofStoragePort(config: SupabaseProofConfig): ProofStoragePort {
  const bucket = createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from(PROOF_BUCKET)

  return {
    async createSignedUploadUrl(orderId) {
      const objectKey = `proofs/${orderId}/${randomUUID()}`
      const { data, error } = await bucket.createSignedUploadUrl(objectKey)
      if (error) throw new Error(`Storage upload address: ${error.name}`)
      return { objectKey, uploadUrl: data.signedUrl }
    },
    async readObjectHeader(objectKey) {
      const { data, error } = await bucket.createSignedUrl(objectKey, 60)
      // A missing object cannot be signed.
      if (error || !data) return null
      const response = await fetch(data.signedUrl, {
        headers: { range: "bytes=0-63" },
        cache: "no-store",
      })
      if (!response.ok) return null
      const header = Buffer.from(await response.arrayBuffer()).subarray(0, 64)
      const total = response.headers.get("content-range")?.split("/")[1]
      const sizeBytes = Number(total ?? response.headers.get("content-length") ?? header.length)
      return { header, sizeBytes }
    },
    async deleteObject(objectKey) {
      const { error } = await bucket.remove([objectKey])
      if (error) throw new Error(`Storage delete: ${error.name}`)
    },
    async createSignedDownloadUrl(objectKey) {
      const { data, error } = await bucket.createSignedUrl(objectKey, DOWNLOAD_TTL_SECONDS, {
        download: true,
      })
      return error ? null : data.signedUrl
    },
  }
}

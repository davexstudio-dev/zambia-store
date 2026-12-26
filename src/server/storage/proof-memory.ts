import { randomUUID } from "node:crypto"

import type { ProofStoragePort, SignedUploadUrl, StoredProofObject } from "./proof-port"

export type MemoryProofStoragePort = ProofStoragePort & {
  putObject(objectKey: string, content: Buffer): void
  reset(): void
}

/** Adaptateur mémoire pour le stockage privé des preuves de paiement (tests et démo). */
export function createMemoryProofStoragePort(): MemoryProofStoragePort {
  const objects = new Map<string, Buffer>()

  return {
    async createSignedUploadUrl(orderId): Promise<SignedUploadUrl> {
      const objectKey = `proofs/${orderId}/${randomUUID()}`
      return {
        objectKey,
        uploadUrl: `memory://upload/${objectKey}`,
      }
    },
    async readObjectHeader(objectKey): Promise<StoredProofObject | null> {
      const content = objects.get(objectKey)
      if (!content) return null
      return {
        header: content.subarray(0, 64),
        sizeBytes: content.length,
      }
    },
    async deleteObject(objectKey): Promise<void> {
      objects.delete(objectKey)
    },
    async createSignedDownloadUrl(objectKey): Promise<string | null> {
      return objects.has(objectKey) ? `memory://download/${objectKey}` : null
    },
    putObject(objectKey, content) {
      objects.set(objectKey, content)
    },
    reset() {
      objects.clear()
    },
  }
}

const PROOF_GLOBAL_KEY = Symbol.for("zambia.memoryProofStorage")

type GlobalWithProof = typeof globalThis & {
  [PROOF_GLOBAL_KEY]?: MemoryProofStoragePort
}

export function getMemoryProofStoragePort(): MemoryProofStoragePort {
  const g = globalThis as GlobalWithProof
  if (!g[PROOF_GLOBAL_KEY]) {
    g[PROOF_GLOBAL_KEY] = createMemoryProofStoragePort()
  }
  return g[PROOF_GLOBAL_KEY]
}

export function resetMemoryProofStoragePort(): void {
  const g = globalThis as GlobalWithProof
  g[PROOF_GLOBAL_KEY]?.reset()
}

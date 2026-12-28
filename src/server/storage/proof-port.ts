export type SignedUploadUrl = {
  objectKey: string
  uploadUrl: string
}

export type StoredProofObject = {
  header: Buffer
  sizeBytes: number
}

/** Port de stockage privé des preuves de paiement (URL signée Supabase ou mémoire en test). */
export interface ProofStoragePort {
  createSignedUploadUrl(orderId: string): Promise<SignedUploadUrl>
  readObjectHeader(objectKey: string): Promise<StoredProofObject | null>
  deleteObject(objectKey: string): Promise<void>
  createSignedDownloadUrl(objectKey: string): Promise<string | null>
}

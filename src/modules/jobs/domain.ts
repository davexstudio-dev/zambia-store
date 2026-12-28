import { z } from "zod"

import { EMAIL_EVENTS } from "@/modules/emails/domain"

export const JOB_TYPES = [
  "send_email",
  "expire_order",
  "anonymize_order",
  "social_post_simulated",
] as const
export type JobType = (typeof JOB_TYPES)[number]

export const JOB_STATUSES = ["en_attente", "en_cours", "reussie", "echouee", "abandonnee"] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

export const LOCK_TTL_MS = 10 * 60_000

const EMAIL_PAYLOAD = z
  .object({
    event: z.enum(EMAIL_EVENTS),
    recipient: z.enum(["customer", "admin"]),
    orderId: z.string().min(1).optional(),
    proofId: z.string().min(1).optional(),
    savId: z.string().min(1).optional(),
  })
  .strict()
export type EmailJobPayload = z.infer<typeof EMAIL_PAYLOAD>

/** A failure that retrying cannot fix: the job is abandoned at once. */
export class PermanentJobError extends Error {}

const EXPIRE_PAYLOAD = z.object({ orderId: z.string().min(1) }).strict()
const ANONYMIZE_PAYLOAD = z.object({ orderId: z.string().min(1) }).strict()
const SOCIAL_PAYLOAD = z.object({ postId: z.string().min(1) }).strict()

export function jobPayloadSchema(type: JobType) {
  if (type === "send_email") return EMAIL_PAYLOAD
  if (type === "expire_order") return EXPIRE_PAYLOAD
  if (type === "anonymize_order") return ANONYMIZE_PAYLOAD
  return SOCIAL_PAYLOAD
}

/** Attente exponentielle : 1 min, 2 min, 4 min... plafonnée à 1 h. */
export function computeBackoffMs(attempts: number): number {
  const baseMs = 60_000
  const maxMs = 60 * 60_000
  return Math.min(maxMs, baseMs * 2 ** Math.max(0, attempts - 1))
}

/** Retire les motifs ressemblant à des jetons/secrets avant de persister une erreur. */
export function sanitizeJobError(message: string): string {
  return message
    .replace(/[^\s<>()"']+@[^\s<>()"']+\.[^\s<>()"']+/g, "[ADRESSE MASQUEE]")
    .replace(/Bearer\s+\S+/gi, "Bearer [MASQUE]")
    .replace(/(password|secret|token|key)=\S+/gi, "$1=[MASQUE]")
    .slice(0, 300)
}

export type JobItem = {
  id: string
  type: JobType
  idempotencyKey: string
  status: JobStatus
  attempts: number
  maxAttempts: number
  runAt: string
  lastError: string | null
  createdAt: string
  updatedAt: string
}

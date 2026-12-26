import { createHash, randomBytes, timingSafeEqual } from "node:crypto"

export const SAV_STATUSES = ["ouverte", "en_cours", "resolue"] as const
export type SavStatus = (typeof SAV_STATUSES)[number]

export type SavAuthorRole = "client" | "admin"

const ALLOWED_TRANSITIONS: Record<SavStatus, readonly SavStatus[]> = {
  ouverte: ["en_cours", "resolue"],
  en_cours: ["resolue"],
  resolue: [],
}

/** Unique source de vérité des transitions d'état SAV. */
export function canTransitionSavStatus(from: SavStatus, to: SavStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export function formatSavNumber(year: number, sequence: number): string {
  return `SAV-${year}-${String(sequence).padStart(4, "0")}`
}

export function generateSavTrackingCode(): string {
  return randomBytes(12).toString("base64url")
}

export function hashSavTrackingCode(code: string): string {
  const salt = randomBytes(16).toString("hex")
  const digest = createHash("sha256").update(`${salt}:${code.trim()}`).digest("hex")
  return `${salt}:${digest}`
}

export function verifySavTrackingCode(code: string, storedHash: string): boolean {
  const parts = storedHash.split(":")
  if (parts.length !== 2) return false
  const [salt, expectedHex] = parts
  if (!salt || !expectedHex) return false

  const actualBuf = createHash("sha256").update(`${salt}:${code.trim()}`).digest()
  const expectedBuf = Buffer.from(expectedHex, "hex")
  if (actualBuf.length !== expectedBuf.length) return false
  return timingSafeEqual(actualBuf, expectedBuf)
}

export type SavMessageItem = {
  id: string
  authorRole: SavAuthorRole
  body: string
  createdAt: string
}

export type SavThread = {
  id: string
  savNumber: string
  subject: string
  orderNumber: string | null
  status: SavStatus
  messages: SavMessageItem[]
  createdAt: string
  updatedAt: string
}

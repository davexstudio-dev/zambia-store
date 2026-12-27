import "server-only"

import { createHash, randomBytes, timingSafeEqual } from "node:crypto"

export function generateOrderTrackingCode(): string {
  return randomBytes(12).toString("base64url")
}

export function hashOrderTrackingCode(code: string): string {
  const salt = randomBytes(16).toString("hex")
  const digest = createHash("sha256").update(`${salt}:${code.trim()}`).digest("hex")
  return `${salt}:${digest}`
}

export function verifyOrderTrackingCode(code: string, storedHash: string): boolean {
  const parts = storedHash.split(":")
  if (parts.length !== 2) return false
  const [salt, expectedHex] = parts
  if (!salt || !expectedHex) return false

  const actualBuf = createHash("sha256").update(`${salt}:${code.trim()}`).digest()
  const expectedBuf = Buffer.from(expectedHex, "hex")
  if (actualBuf.length !== expectedBuf.length) return false
  return timingSafeEqual(actualBuf, expectedBuf)
}

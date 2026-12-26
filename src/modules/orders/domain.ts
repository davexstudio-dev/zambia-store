import { createHash, randomBytes, timingSafeEqual } from "node:crypto"

export const ORDER_STATUSES = ["recue", "validee", "en_suivi", "annulee"] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export function formatOrderNumber(year: number, sequence: number): string {
  return `ZB-${year}-${String(sequence).padStart(4, "0")}`
}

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

export type PaymentMethodInstruction = {
  id: "wave" | "orange_money" | "mtn_momo" | "virement"
  label: string
  accountLabel: string
  value: string
  isDemo: boolean
}

/** Coordonnées de démonstration marquées DÉMO. Aucun paiement n'est débité en ligne. */
export const PAYMENT_INSTRUCTIONS_DEMO: readonly PaymentMethodInstruction[] = [
  {
    id: "wave",
    label: "Wave",
    accountLabel: "Numéro Wave (DÉMO)",
    value: "+225 07 00 00 00 01",
    isDemo: true,
  },
  {
    id: "orange_money",
    label: "Orange Money",
    accountLabel: "Numéro Orange Money (DÉMO)",
    value: "+225 07 00 00 00 02",
    isDemo: true,
  },
  {
    id: "mtn_momo",
    label: "MTN MoMo",
    accountLabel: "Numéro MTN MoMo (DÉMO)",
    value: "+225 05 00 00 00 03",
    isDemo: true,
  },
  {
    id: "virement",
    label: "Virement bancaire",
    accountLabel: "IBAN (DÉMO)",
    value: "CI00 0000 0000 0000 0000 0000 00",
    isDemo: true,
  },
] as const

export type OrderLineSnapshot = {
  productName: string
  colorLabel: string
  materialLabel: string
  styleLabel: string
  size: string
  quantity: number
  unitPriceFcfa: number
  lineTotalFcfa: number
}

export type PublicOrder = {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  status: OrderStatus
  totalFcfa: number
  lines: OrderLineSnapshot[]
  createdAt: string
  updatedAt: string
}

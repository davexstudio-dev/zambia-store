export const ORDER_STATUSES = ["recue", "validee", "en_suivi", "annulee"] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const PROOF_STATUSES = ["en_attente", "acceptee", "rejetee"] as const
export type ProofStatus = (typeof PROOF_STATUSES)[number]

/** Les coordonnées de paiement ne servent que tant qu'aucune preuve n'est attendue en lecture. */
export function awaitsPayment(order: {
  status: OrderStatus
  proofs: readonly { status: ProofStatus }[]
}): boolean {
  return (
    order.status === "recue" &&
    !order.proofs.some((proof) => proof.status === "en_attente" || proof.status === "acceptee")
  )
}

export const MAX_ORDER_LINES = 20
export const MAX_PROOF_BYTES = 5 * 1024 * 1024

/** Uploads allowed per order, rejected ones included. */
export const MAX_PROOFS_PER_ORDER = 10

export const ALLOWED_PROOF_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const
export type AllowedProofMimeType = (typeof ALLOWED_PROOF_MIME_TYPES)[number]

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  recue: ["validee", "annulee"],
  validee: ["en_suivi", "annulee"],
  en_suivi: [],
  annulee: [],
}

/** Unique source de vérité des transitions d'état de commande. */
export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to)
}

/**
 * Détecte le type MIME réel d'une preuve depuis ses octets d'en-tête (magic bytes).
 * Refuse explicitement SVG et tout format non autorisé.
 */
export function sniffProofMimeType(header: Buffer | Uint8Array): AllowedProofMimeType | null {
  if (header.length < 4) return null
  const buf = Buffer.from(header)

  // Refuse SVG/XML explicite
  const textStart = buf
    .subarray(0, Math.min(buf.length, 64))
    .toString("utf8")
    .trimStart()
    .toLowerCase()
  if (textStart.startsWith("<svg") || textStart.startsWith("<?xml")) {
    return null
  }

  // PDF: %PDF
  if (buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "%PDF") {
    return "application/pdf"
  }

  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return "image/png"
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg"
  }

  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp"
  }

  return null
}

export function formatOrderNumber(year: number, sequence: number): string {
  return `ZB-${year}-${String(sequence).padStart(4, "0")}`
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

export type PaymentOverrides = {
  wave?: string
  orangeMoney?: string
  mtnMomo?: string
  iban?: string
}

export const OVERRIDE_KEYS = {
  wave: "wave",
  orange_money: "orangeMoney",
  mtn_momo: "mtnMomo",
  virement: "iban",
} as const

/** Configured coordinates replace the fictional ones, which stay marked DEMO otherwise. */
export function resolvePaymentMethods(
  overrides: PaymentOverrides = {},
): PaymentMethodInstruction[] {
  return PAYMENT_INSTRUCTIONS_DEMO.map((method) => {
    const value = overrides[OVERRIDE_KEYS[method.id]]?.trim()
    if (!value) return { ...method }
    return {
      ...method,
      value,
      isDemo: false,
      accountLabel: method.accountLabel.replace(" (DÉMO)", ""),
    }
  })
}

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

export type OrderProofItem = {
  id: string
  mimeType: string
  sizeBytes: number
  status: ProofStatus
  rejectionReason: string | null
  createdAt: string
}

export type PublicOrder = {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  status: OrderStatus
  totalFcfa: number
  carrier: string | null
  carrierTrackingNumber: string | null
  shippingNote: string | null
  lines: OrderLineSnapshot[]
  proofs: OrderProofItem[]
  createdAt: string
  updatedAt: string
}

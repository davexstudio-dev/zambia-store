export const PAYMENT_METHOD_IDS = ["wave", "orange_money", "mtn_momo", "virement"] as const
export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number]

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  wave: "Wave",
  orange_money: "Orange Money",
  mtn_momo: "MTN MoMo",
  virement: "Virement (IBAN)",
}

/** Numéro Mobile Money, ou IBAN pour le virement. Les espaces sont tolérés. */
export function isValidPaymentValue(id: PaymentMethodId, value: string): boolean {
  const compact = value.replace(/[ .-]/g, "")
  return id === "virement"
    ? /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/i.test(compact)
    : /^\+?\d{8,15}$/.test(compact)
}

/** Seuls les quatre derniers caractères sortent en administration. */
export function maskPaymentValue(value: string): string {
  return `•••• ${value.replace(/[ .-]/g, "").slice(-4)}`
}

export type AdminPaymentMethod = {
  id: PaymentMethodId
  label: string
  configured: boolean
  /** `null` si rien n'est configuré, ou si la valeur ne se déchiffre pas avec la clé active. */
  maskedValue: string | null
  updatedAt: string | null
}

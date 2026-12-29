import type { Locale } from "@/lib/i18n/config"

/** Shared with the server so that the download keeps the same name. */
export function receiptFileName(orderNumber: string, locale: Locale): string {
  return `${locale === "en" ? "receipt" : "recu"}-${orderNumber}.pdf`
}

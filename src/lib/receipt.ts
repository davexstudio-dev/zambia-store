import type { Locale } from "@/lib/i18n/config"
import { receiptFileName } from "@/lib/receipt-file-name"

/** Downloads the PDF receipt in the visitor's language; `false` when it could not be built. */
export async function downloadReceipt(
  locale: Locale,
  order: { orderNumber: string; trackingCode: string },
): Promise<boolean> {
  const response = await fetch("/api/orders/receipt", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      orderNumber: order.orderNumber,
      trackingCode: order.trackingCode,
      locale,
    }),
  }).catch(() => null)
  if (!response?.ok) return false
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement("a")
  link.href = url
  link.download = receiptFileName(order.orderNumber, locale)
  link.click()
  // Some mobile browsers start the download after the click returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
  return true
}

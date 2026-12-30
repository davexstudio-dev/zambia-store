import { NextResponse } from "next/server"
import { z } from "zod"
import { awaitsPayment } from "@/modules/orders/domain"
import { buildOrderReceiptPdf, receiptFileName } from "@/modules/orders/receipt-pdf"
import { lookupOrderByCode } from "@/modules/orders/server"
import { loadPaymentMethods } from "@/modules/payments/server"
import { readServerConfig } from "@/server/config"
import { clientKeyFrom } from "@/server/context"
import { apiError, localeFrom, parseBody, withApiErrors } from "@/server/http"
import { logError } from "@/server/log"
import { isSameOrigin } from "@/server/origin"
import { targetKey } from "@/server/rate-limit"
import { db, rateLimiters } from "@/server/runtime"

const receiptRequestSchema = z.object({
  orderNumber: z.string().min(1).max(40),
  trackingCode: z.string().min(1).max(80),
  locale: z.enum(["fr", "en"]).optional(),
})

export const POST = withApiErrors("receipt", async (request) => {
  const headerLocale = localeFrom(request.headers)
  if (!isSameOrigin(request)) return apiError("forbidden", headerLocale)
  const tooMany = (retryAfterSeconds: number) =>
    apiError("rateLimited", headerLocale, { "retry-after": String(retryAfterSeconds) })
  const limit = await rateLimiters.default.limit(clientKeyFrom(request.headers))
  if (!limit.success) return tooMany(limit.retryAfterSeconds)
  if (!db) {
    logError("receipt", new Error("database not configured"))
    return apiError("unavailable", headerLocale)
  }

  const input = await parseBody(request, receiptRequestSchema)
  if (!input) return apiError("badRequest", headerLocale)
  const locale = input.locale ?? headerLocale
  const guesses = await rateLimiters.target.limit(targetKey("order", input.orderNumber))
  if (!guesses.success) return tooMany(guesses.retryAfterSeconds)

  const order = await lookupOrderByCode(db, input.orderNumber, input.trackingCode)
  if (!order) return apiError("unknownOrder", locale)

  // Une coordonnée illisible fait échouer le reçu plutôt que d'y imprimer une valeur fictive.
  const paymentMethods = awaitsPayment(order)
    ? await loadPaymentMethods(db, readServerConfig().settingsEncryptionKey)
    : []

  const bytes = await buildOrderReceiptPdf({
    locale,
    orderNumber: order.orderNumber,
    trackingCode: input.trackingCode,
    createdAt: order.createdAt,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryAddress: order.deliveryAddress,
    totalFcfa: order.totalFcfa,
    lines: order.lines,
    paymentMethods,
  })

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${receiptFileName(order.orderNumber, locale)}"`,
      "cache-control": "no-store",
    },
  })
})

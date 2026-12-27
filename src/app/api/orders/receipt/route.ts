import { NextResponse } from "next/server"
import { z } from "zod"

import { resolvePaymentMethods } from "@/modules/orders/domain"
import { buildOrderReceiptPdf } from "@/modules/orders/receipt-pdf"
import { lookupOrderByCode } from "@/modules/orders/server"
import { readServerConfig } from "@/server/config"
import { clientKeyFrom } from "@/server/context"
import { db, rateLimiters } from "@/server/runtime"

const receiptRequestSchema = z.object({
  orderNumber: z.string().min(1),
  trackingCode: z.string().min(1),
})

export async function POST(request: Request) {
  const limit = await rateLimiters.default.limit(clientKeyFrom(request.headers))
  if (!limit.success) {
    return NextResponse.json(
      { error: "Trop de requêtes, réessayez plus tard." },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    )
  }
  if (!db) {
    return NextResponse.json({ error: "Base de données non configurée." }, { status: 503 })
  }

  const parsed = receiptRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 })
  }

  const order = await lookupOrderByCode(db, parsed.data.orderNumber, parsed.data.trackingCode)
  if (!order) {
    return NextResponse.json({ error: "Commande ou code invalide." }, { status: 401 })
  }

  const bytes = await buildOrderReceiptPdf({
    orderNumber: order.orderNumber,
    trackingCode: parsed.data.trackingCode,
    createdAt: order.createdAt,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryAddress: order.deliveryAddress,
    totalFcfa: order.totalFcfa,
    lines: order.lines,
    paymentMethods: resolvePaymentMethods(readServerConfig().payment),
  })

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="recu-${order.orderNumber}.pdf"`,
      "cache-control": "no-store",
    },
  })
}

import { NextResponse } from "next/server"
import { z } from "zod"

import { getDb } from "@/db"
import { buildOrderReceiptPdf } from "@/modules/orders/receipt-pdf"
import { lookupOrderByCode } from "@/modules/orders/server"

const receiptRequestSchema = z.object({
  orderNumber: z.string().min(1),
  trackingCode: z.string().min(1),
})

export async function POST(request: Request) {
  const db = getDb()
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

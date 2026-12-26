import { PDFDocument, rgb, StandardFonts } from "pdf-lib"

import { formatFcfa } from "@/modules/catalog/domain"
import { type OrderLineSnapshot, PAYMENT_INSTRUCTIONS_DEMO } from "./domain"

export type OrderReceiptInput = {
  orderNumber: string
  trackingCode: string
  createdAt: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  totalFcfa: number
  lines: readonly OrderLineSnapshot[]
}

/**
 * Génère le reçu PDF récapitulatif de commande (pdf-lib, police standard embarquée).
 * Ce reçu ne prouve aucun paiement.
 */
export async function buildOrderReceiptPdf(input: OrderReceiptInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Reçu ZAMBIA STORE ${input.orderNumber}`)
  doc.setSubject("Récapitulatif de commande (données de démonstration DÉMO)")

  const page = doc.addPage([595, 842])
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)

  let y = 790
  const draw = (text: string, options?: { size?: number; isBold?: boolean; indent?: number }) => {
    // WinAnsi (police Helvetica standard) ne supporte pas l'espace fine insécable (U+202F).
    const safeText = text.replace(/[\u202f\u00a0]/g, " ")
    page.drawText(safeText, {
      x: 48 + (options?.indent ?? 0),
      y,
      size: options?.size ?? 11,
      font: options?.isBold ? bold : font,
      color: rgb(0.035, 0.035, 0.035),
    })
    y -= (options?.size ?? 11) + 7
  }

  draw("ZAMBIA STORE — RECU DE COMMANDE (DEMO)", { size: 16, isBold: true })
  y -= 6
  draw(`Numero de commande : ${input.orderNumber}`, { isBold: true })
  draw(`Code de suivi (secret) : ${input.trackingCode}`, { isBold: true })
  draw(`Date : ${input.createdAt}`)
  y -= 6
  draw(`Cliente : ${input.customerName}`)
  draw(`Telephone : ${input.customerPhone}`)
  draw(`Livraison : ${input.deliveryAddress}`)
  y -= 10
  draw("Lignes de commande :", { isBold: true })
  for (const line of input.lines) {
    draw(
      `- ${line.quantity}x ${line.productName} (${line.colorLabel}, ${line.size}, ${line.materialLabel}, ${line.styleLabel}) : ${formatFcfa(line.lineTotalFcfa)}`,
      { size: 10, indent: 8 },
    )
  }
  y -= 6
  draw(`TOTAL : ${formatFcfa(input.totalFcfa)}`, { size: 13, isBold: true })
  y -= 10
  draw("Instructions de paiement (DEMO - aucun paiement debite en ligne) :", { isBold: true })
  for (const method of PAYMENT_INSTRUCTIONS_DEMO) {
    draw(`- ${method.label} : ${method.value} (motif : ${input.orderNumber})`, {
      size: 10,
      indent: 8,
    })
  }
  y -= 8
  draw("Ce recu recapitule votre commande et ne prouve aucun paiement.", { size: 9 })

  return doc.save()
}

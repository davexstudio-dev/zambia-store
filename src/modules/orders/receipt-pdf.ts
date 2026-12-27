import { readFile } from "node:fs/promises"
import path from "node:path"
import fontkit from "@pdf-lib/fontkit"
import { PDFDocument, type PDFFont, rgb } from "pdf-lib"

import { formatFcfa } from "@/modules/catalog/domain"
import {
  type OrderLineSnapshot,
  PAYMENT_INSTRUCTIONS_DEMO,
  type PaymentMethodInstruction,
} from "./domain"

export type OrderReceiptInput = {
  orderNumber: string
  trackingCode: string
  createdAt: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  totalFcfa: number
  lines: readonly OrderLineSnapshot[]
  paymentMethods?: readonly PaymentMethodInstruction[]
}

const PAGE = { width: 595, height: 842, margin: 48, top: 790 } as const

// The standard PDF fonts cannot write ɛ, ɔ or ŋ, which appear in Ivorian names and places.
function loadFont(file: string) {
  return readFile(path.join(process.cwd(), "assets", "fonts", file))
}

/** Splits a text into lines that fit the given width, cutting words that are wider than it. */
function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate
      continue
    }
    if (line) lines.push(line)
    line = ""
    for (const char of word) {
      if (font.widthOfTextAtSize(line + char, size) > maxWidth) {
        lines.push(line)
        line = char
      } else {
        line += char
      }
    }
  }
  if (line) lines.push(line)
  return lines
}

/**
 * Génère le reçu PDF récapitulatif de commande (pdf-lib, police DejaVu Sans embarquée).
 * Ce reçu ne prouve aucun paiement.
 */
export async function buildOrderReceiptPdf(input: OrderReceiptInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.registerFontkit(fontkit)
  doc.setTitle(`Reçu ZAMBIA STORE ${input.orderNumber}`)
  doc.setSubject("Récapitulatif de commande (données de démonstration DÉMO)")

  let page = doc.addPage([PAGE.width, PAGE.height])
  const font = await doc.embedFont(await loadFont("DejaVuSans.ttf"), { subset: true })
  const bold = await doc.embedFont(await loadFont("DejaVuSans-Bold.ttf"), { subset: true })

  let y: number = PAGE.top
  const draw = (text: string, options?: { size?: number; isBold?: boolean; indent?: number }) => {
    const size = options?.size ?? 11
    const used = options?.isBold ? bold : font
    const x = PAGE.margin + (options?.indent ?? 0)
    for (const line of wrap(text, used, size, PAGE.width - PAGE.margin - x)) {
      if (y < PAGE.margin) {
        page = doc.addPage([PAGE.width, PAGE.height])
        y = PAGE.top
      }
      page.drawText(line, { x, y, size, font: used, color: rgb(0.035, 0.035, 0.035) })
      y -= size + 7
    }
  }

  draw("ZAMBIA STORE — REÇU DE COMMANDE (DÉMO)", { size: 15, isBold: true })
  y -= 6
  draw(`Numéro de commande : ${input.orderNumber}`, { isBold: true })
  draw(`Code de suivi (secret) : ${input.trackingCode}`, { isBold: true })
  draw(`Date : ${input.createdAt}`)
  y -= 6
  draw(`Cliente : ${input.customerName}`)
  draw(`Téléphone : ${input.customerPhone}`)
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
  draw("Instructions de paiement (DÉMO - aucun paiement débité en ligne) :", { isBold: true })
  for (const method of input.paymentMethods ?? PAYMENT_INSTRUCTIONS_DEMO) {
    draw(`- ${method.label} : ${method.value} (motif : ${input.orderNumber})`, {
      size: 10,
      indent: 8,
    })
  }
  y -= 8
  draw("Ce reçu récapitule votre commande et ne prouve aucun paiement.", { size: 9 })

  return doc.save()
}

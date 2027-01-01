import { readFile } from "node:fs/promises"
import path from "node:path"
import fontkit from "@pdf-lib/fontkit"
import { PDFDocument, type PDFFont, rgb } from "pdf-lib"

import type { Locale } from "@/lib/i18n/config"
import { receiptFileName } from "@/lib/receipt-file-name"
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
  /** Language of every label; line names are those recorded with the order. */
  locale?: Locale
}

const COPY = {
  fr: {
    title: (order: string) => `Reçu ZAMBIA STORE ${order}`,
    subject: "Récapitulatif de commande (données de démonstration DÉMO)",
    heading: "ZAMBIA STORE — REÇU DE COMMANDE (DÉMO)",
    number: (value: string) => `Numéro de commande : ${value}`,
    code: (value: string) => `Code de suivi (secret) : ${value}`,
    date: (value: string) => `Date : ${value}`,
    customer: (value: string) => `Cliente : ${value}`,
    phone: (value: string) => `Téléphone : ${value}`,
    delivery: (value: string) => `Livraison : ${value}`,
    lines: "Lignes de commande :",
    line: (label: string, amount: string) => `- ${label} : ${amount}`,
    total: (value: string) => `TOTAL : ${value}`,
    payment: "Instructions de paiement (DÉMO - aucun paiement débité en ligne) :",
    method: (label: string, value: string, order: string) =>
      `- ${label} : ${value} (motif : ${order})`,
    disclaimer: "Ce reçu récapitule votre commande et ne prouve aucun paiement.",
    bankTransfer: "Virement bancaire",
  },
  en: {
    title: (order: string) => `ZAMBIA STORE receipt ${order}`,
    subject: "Order summary (DEMO data)",
    heading: "ZAMBIA STORE — ORDER RECEIPT (DEMO)",
    number: (value: string) => `Order number: ${value}`,
    code: (value: string) => `Tracking code (secret): ${value}`,
    date: (value: string) => `Date: ${value}`,
    customer: (value: string) => `Customer: ${value}`,
    phone: (value: string) => `Phone: ${value}`,
    delivery: (value: string) => `Delivery: ${value}`,
    lines: "Order lines:",
    line: (label: string, amount: string) => `- ${label}: ${amount}`,
    total: (value: string) => `TOTAL: ${value}`,
    payment: "Payment instructions (DEMO - nothing is charged online):",
    method: (label: string, value: string, order: string) =>
      `- ${label}: ${value} (reference: ${order})`,
    disclaimer: "This receipt summarises your order and is not proof of payment.",
    bankTransfer: "Bank transfer",
  },
} satisfies Record<Locale, unknown>

export { receiptFileName }

export type ReceiptRow = {
  text: string
  size?: number
  isBold?: boolean
  indent?: number
  /** Extra space above the row. */
  gap?: number
}

function paymentRows(input: OrderReceiptInput, t: (typeof COPY)[Locale]): ReceiptRow[] {
  const methods = input.paymentMethods ?? PAYMENT_INSTRUCTIONS_DEMO
  if (methods.length === 0) return []
  return [
    { text: t.payment, isBold: true, gap: 10 },
    ...methods.map((method) => ({
      text: t.method(
        method.id === "virement" ? t.bankTransfer : method.label,
        method.value,
        input.orderNumber,
      ),
      size: 10,
      indent: 8,
    })),
  ]
}

/** The text of the receipt, row by row: what the PDF draws, and what the tests read. */
export function receiptRows(input: OrderReceiptInput): ReceiptRow[] {
  const t = COPY[input.locale ?? "fr"]
  return [
    { text: t.heading, size: 15, isBold: true },
    { text: t.number(input.orderNumber), isBold: true, gap: 6 },
    { text: t.code(input.trackingCode), isBold: true },
    { text: t.date(input.createdAt) },
    { text: t.customer(input.customerName), gap: 6 },
    { text: t.phone(input.customerPhone) },
    { text: t.delivery(input.deliveryAddress) },
    { text: t.lines, isBold: true, gap: 10 },
    ...input.lines.map((line) => ({
      text: t.line(
        `${line.quantity}x ${line.productName} (${line.colorLabel}, ${line.size}, ${line.materialLabel}, ${line.styleLabel})`,
        formatFcfa(line.lineTotalFcfa),
      ),
      size: 10,
      indent: 8,
    })),
    { text: t.total(formatFcfa(input.totalFcfa)), size: 13, isBold: true, gap: 6 },
    ...paymentRows(input, t),
    { text: t.disclaimer, size: 9, gap: 8 },
  ]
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
  const locale = input.locale ?? "fr"
  const t = COPY[locale]
  doc.setTitle(t.title(input.orderNumber))
  doc.setSubject(t.subject)
  doc.setLanguage(locale)

  let page = doc.addPage([PAGE.width, PAGE.height])
  const font = await doc.embedFont(await loadFont("DejaVuSans.ttf"), { subset: true })
  const bold = await doc.embedFont(await loadFont("DejaVuSans-Bold.ttf"), { subset: true })

  let y: number = PAGE.top
  for (const row of receiptRows(input)) {
    const size = row.size ?? 11
    const used = row.isBold ? bold : font
    const x = PAGE.margin + (row.indent ?? 0)
    y -= row.gap ?? 0
    for (const line of wrap(row.text, used, size, PAGE.width - PAGE.margin - x)) {
      if (y < PAGE.margin) {
        page = doc.addPage([PAGE.width, PAGE.height])
        y = PAGE.top
      }
      page.drawText(line, { x, y, size, font: used, color: rgb(0.035, 0.035, 0.035) })
      y -= size + 7
    }
  }

  return doc.save()
}

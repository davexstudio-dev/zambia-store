import { PDFDocument } from "pdf-lib"
import { describe, expect, it } from "vitest"

import { buildOrderReceiptPdf, receiptFileName, receiptRows } from "@/modules/orders/receipt-pdf"

describe("reçu PDF (pdf-lib)", () => {
  it("génère un PDF valide contenant les informations clés de la commande", async () => {
    const bytes = await buildOrderReceiptPdf({
      orderNumber: "ZB-2026-0001",
      trackingCode: "CODE-SECRET-TEST",
      createdAt: "2026-12-26T21:00:00.000Z",
      customerName: "Awa Koné",
      customerPhone: "+2250700000000",
      deliveryAddress: "Cocody, Abidjan",
      totalFcfa: 22_000,
      lines: [
        {
          productName: "Tee-shirt Uni Classique",
          colorLabel: "Noir profond",
          materialLabel: "Coton 180 g/m²",
          styleLabel: "Classique",
          size: "L",
          quantity: 2,
          unitPriceFcfa: 11_000,
          lineTotalFcfa: 22_000,
        },
      ],
    })

    expect(bytes.length).toBeGreaterThan(500)
    const header = Buffer.from(bytes.slice(0, 5)).toString("ascii")
    expect(header).toBe("%PDF-")

    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(1)
    expect(doc.getTitle()).toContain("ZB-2026-0001")
    expect(doc.getSubject()).toContain("DÉMO")
  })

  it("accepte les caractères des langues ivoiriennes et de longues adresses", async () => {
    const bytes = await buildOrderReceiptPdf({
      orderNumber: "ZB-2026-0002",
      trackingCode: "CODE-SECRET-TEST",
      createdAt: "2026-12-26T21:00:00.000Z",
      customerName: "Kɔfi Ɛhui Ŋɔrɔ 🎉",
      customerPhone: "+2250700000000",
      deliveryAddress: "Yopougon Niangon, rue des écoles, ".repeat(8),
      totalFcfa: 11_000,
      lines: Array.from({ length: 40 }, () => ({
        productName: "Tee-shirt Uni Classique",
        colorLabel: "Noir profond",
        materialLabel: "Coton 180 g/m²",
        styleLabel: "Classique",
        size: "L",
        quantity: 1,
        unitPriceFcfa: 11_000,
        lineTotalFcfa: 11_000,
      })),
    })

    const doc = await PDFDocument.load(bytes)
    // Nothing may be drawn below the bottom edge: long orders continue on a new page.
    expect(doc.getPageCount()).toBeGreaterThan(1)
  })
})

describe("reçu bilingue", () => {
  const order = {
    orderNumber: "ZB-2026-0003",
    trackingCode: "CODE",
    createdAt: "2026-12-26T21:00:00.000Z",
    customerName: "Awa",
    customerPhone: "+2250700000000",
    deliveryAddress: "Cocody",
    totalFcfa: 9_000,
    lines: [],
  }
  const text = (locale: "fr" | "en") =>
    receiptRows({ ...order, locale })
      .map((row) => row.text)
      .join("\n")

  it("rédige le reçu en français avec la mention DÉMO", async () => {
    expect(text("fr")).toContain("REÇU DE COMMANDE (DÉMO)")
    expect(text("fr")).toContain("Virement bancaire")
    const doc = await PDFDocument.load(await buildOrderReceiptPdf({ ...order, locale: "fr" }))
    expect(doc.getTitle()).toBe("Reçu ZAMBIA STORE ZB-2026-0003")
    expect(receiptFileName(order.orderNumber, "fr")).toBe("recu-ZB-2026-0003.pdf")
  })

  it("rédige le reçu en anglais avec la mention DEMO", async () => {
    expect(text("en")).toContain("ORDER RECEIPT (DEMO)")
    expect(text("en")).toContain("Bank transfer")
    expect(text("en")).not.toMatch(/Commande|Livraison|Virement/)
    const doc = await PDFDocument.load(await buildOrderReceiptPdf({ ...order, locale: "en" }))
    expect(doc.getTitle()).toBe("ZAMBIA STORE receipt ZB-2026-0003")
    expect(doc.getSubject()).toContain("DEMO")
    expect(receiptFileName(order.orderNumber, "en")).toBe("receipt-ZB-2026-0003.pdf")
  })
})

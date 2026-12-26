import "server-only"

import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { orderLines, orders, products } from "@/db/schema"
import type { Locale } from "@/lib/i18n/config"
import {
  type AllowedCombination,
  type CatalogOption,
  calculateLinePrice,
  PricingError,
} from "@/modules/catalog/domain"
import {
  formatOrderNumber,
  generateOrderTrackingCode,
  hashOrderTrackingCode,
  type OrderStatus,
  type PublicOrder,
  verifyOrderTrackingCode,
} from "./domain"

export type OrdersDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select" | "update"
>

export type CreateOrderLineInput = {
  productId: string
  colorLabel: string
  materialId: string
  styleId: string
  size: string
  quantity: number
}

export type CreateOrderInput = {
  idempotencyKey: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  customerEmail?: string
  locale: Locale
  lines: readonly CreateOrderLineInput[]
}

export type CreateOrderResult =
  | {
      ok: true
      id: string
      orderNumber: string
      trackingCode: string
      status: OrderStatus
      totalFcfa: number
      createdAt: string
      lines: PublicOrder["lines"]
    }
  | { ok: false; reason: "not_found" | "invalid_combination"; message: string }

async function loadPublicOrder(db: OrdersDatabase, orderId: string): Promise<PublicOrder | null> {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId))
  if (!order) return null

  const lines = await db.select().from(orderLines).where(eq(orderLines.orderId, order.id))
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryAddress: order.deliveryAddress,
    status: order.status as OrderStatus,
    totalFcfa: order.totalFcfa,
    createdAt: new Date(order.createdAtMs).toISOString(),
    updatedAt: new Date(order.updatedAtMs).toISOString(),
    lines: lines.map((l) => ({
      productName: l.productName,
      colorLabel: l.colorLabel,
      materialLabel: l.materialLabel,
      styleLabel: l.styleLabel,
      size: l.size,
      quantity: l.quantity,
      unitPriceFcfa: l.unitPriceFcfa,
      lineTotalFcfa: l.lineTotalFcfa,
    })),
  }
}

export async function createOrder(
  db: OrdersDatabase,
  input: CreateOrderInput,
  nowMs: number,
): Promise<CreateOrderResult> {
  // Idempotence : même clé = même commande, aucun doublon.
  const [existingByKey] = await db
    .select()
    .from(orders)
    .where(eq(orders.idempotencyKey, input.idempotencyKey.trim()))
  if (existingByKey) {
    const loaded = await loadPublicOrder(db, existingByKey.id)
    if (loaded) {
      return {
        ok: true,
        id: loaded.id,
        orderNumber: loaded.orderNumber,
        trackingCode: "",
        status: loaded.status,
        totalFcfa: loaded.totalFcfa,
        createdAt: loaded.createdAt,
        lines: loaded.lines,
      }
    }
  }

  let totalFcfa = 0
  const pricedLines: Array<{
    productId: string
    productName: string
    colorLabel: string
    materialLabel: string
    styleLabel: string
    size: string
    quantity: number
    unitPriceFcfa: number
    lineTotalFcfa: number
  }> = []

  for (const line of input.lines) {
    const [product] = await db.select().from(products).where(eq(products.id, line.productId))
    if (!product?.isPublished) {
      return { ok: false, reason: "not_found", message: "Produit introuvable ou non publié." }
    }

    const materials = JSON.parse(product.materialsJson) as CatalogOption[]
    const styles = JSON.parse(product.stylesJson) as CatalogOption[]
    const sizes = JSON.parse(product.sizesJson) as string[]
    const allowedCombinations = JSON.parse(product.allowedCombinationsJson) as AllowedCombination[]

    try {
      const priced = calculateLinePrice(
        {
          id: product.id,
          basePriceFcfa: product.basePriceFcfa,
          materials,
          styles,
          sizes,
          allowedCombinations,
        },
        {
          materialId: line.materialId,
          styleId: line.styleId,
          size: line.size,
          quantity: line.quantity,
        },
      )

      const material = materials.find((m) => m.id === line.materialId)
      const style = styles.find((s) => s.id === line.styleId)
      totalFcfa += priced.lineTotalFcfa
      pricedLines.push({
        productId: product.id,
        productName: input.locale === "en" ? product.nameEn : product.nameFr,
        colorLabel: line.colorLabel.trim(),
        materialLabel:
          (input.locale === "en" ? material?.labelEn : material?.labelFr) ?? line.materialId,
        styleLabel: (input.locale === "en" ? style?.labelEn : style?.labelFr) ?? line.styleId,
        size: line.size,
        quantity: line.quantity,
        unitPriceFcfa: priced.unitPriceFcfa,
        lineTotalFcfa: priced.lineTotalFcfa,
      })
    } catch (error) {
      if (error instanceof PricingError) {
        return { ok: false, reason: "invalid_combination", message: error.message }
      }
      throw error
    }
  }

  const allOrders = await db.select({ id: orders.id }).from(orders)
  const orderId = randomUUID()
  const year = new Date(nowMs).getUTCFullYear()
  const orderNumber = formatOrderNumber(year, allOrders.length + 1)
  const trackingCode = generateOrderTrackingCode()
  const trackingCodeHash = hashOrderTrackingCode(trackingCode)

  await db.insert(orders).values({
    id: orderId,
    orderNumber,
    idempotencyKey: input.idempotencyKey.trim(),
    trackingCodeHash,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    deliveryAddress: input.deliveryAddress.trim(),
    customerEmail: input.customerEmail?.trim() || null,
    locale: input.locale,
    status: "recue",
    totalFcfa,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  })

  for (const line of pricedLines) {
    await db.insert(orderLines).values({
      id: randomUUID(),
      orderId,
      ...line,
    })
  }

  return {
    ok: true,
    id: orderId,
    orderNumber,
    trackingCode,
    status: "recue",
    totalFcfa,
    createdAt: new Date(nowMs).toISOString(),
    lines: pricedLines.map(({ productId: _productId, ...rest }) => rest),
  }
}

export async function lookupOrderByCode(
  db: OrdersDatabase,
  orderNumber: string,
  trackingCode: string,
): Promise<PublicOrder | null> {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber.trim().toUpperCase()))
  if (!order) return null
  if (!verifyOrderTrackingCode(trackingCode, order.trackingCodeHash)) {
    return null
  }
  return loadPublicOrder(db, order.id)
}

import "server-only"

import { randomUUID } from "node:crypto"
import { asc, desc, eq } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { orderLines, orderStatusHistory, orders, paymentProofs, products } from "@/db/schema"
import type { Locale } from "@/lib/i18n/config"
import { recordAuditLog } from "@/modules/audit/server"
import {
  type AllowedCombination,
  type CatalogOption,
  calculateLinePrice,
  PricingError,
} from "@/modules/catalog/domain"
import type { ProofStoragePort } from "@/server/storage/proof-port"
import {
  canTransitionOrderStatus,
  formatOrderNumber,
  generateOrderTrackingCode,
  hashOrderTrackingCode,
  MAX_PROOF_BYTES,
  type OrderProofItem,
  type OrderStatus,
  type ProofStatus,
  type PublicOrder,
  sniffProofMimeType,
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
  const proofs = await db
    .select()
    .from(paymentProofs)
    .where(eq(paymentProofs.orderId, order.id))
    .orderBy(desc(paymentProofs.createdAtMs))

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryAddress: order.deliveryAddress,
    status: order.status as OrderStatus,
    totalFcfa: order.totalFcfa,
    carrier: order.carrier,
    carrierTrackingNumber: order.carrierTrackingNumber,
    shippingNote: order.shippingNote,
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
    proofs: proofs.map((p) => ({
      id: p.id,
      mimeType: p.mimeType,
      sizeBytes: p.sizeBytes,
      status: p.status as ProofStatus,
      rejectionReason: p.rejectionReason,
      createdAt: new Date(p.createdAtMs).toISOString(),
    })),
  }
}

export async function createOrder(
  db: OrdersDatabase,
  input: CreateOrderInput,
  nowMs: number,
): Promise<CreateOrderResult> {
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

export async function requestProofUpload(
  db: OrdersDatabase,
  proofStorage: ProofStoragePort,
  orderNumber: string,
  trackingCode: string,
) {
  const order = await lookupOrderByCode(db, orderNumber, trackingCode)
  if (!order) return null
  return proofStorage.createSignedUploadUrl(order.id)
}

export type ConfirmProofResult =
  | { ok: true; proof: OrderProofItem }
  | { ok: false; reason: "unauthorized" | "invalid_file" | "not_found" }

export async function confirmProofUpload(
  db: OrdersDatabase,
  proofStorage: ProofStoragePort,
  input: { orderNumber: string; trackingCode: string; objectKey: string },
  nowMs: number,
): Promise<ConfirmProofResult> {
  const order = await lookupOrderByCode(db, input.orderNumber, input.trackingCode)
  if (!order) return { ok: false, reason: "unauthorized" }

  const stored = await proofStorage.readObjectHeader(input.objectKey)
  if (!stored) return { ok: false, reason: "not_found" }

  const mimeType = sniffProofMimeType(stored.header)
  if (!mimeType || stored.sizeBytes <= 0 || stored.sizeBytes > MAX_PROOF_BYTES) {
    await proofStorage.deleteObject(input.objectKey)
    return { ok: false, reason: "invalid_file" }
  }

  const id = randomUUID()
  await db.insert(paymentProofs).values({
    id,
    orderId: order.id,
    objectKey: input.objectKey,
    mimeType,
    sizeBytes: stored.sizeBytes,
    status: "en_attente",
    createdAtMs: nowMs,
  })

  return {
    ok: true,
    proof: {
      id,
      mimeType,
      sizeBytes: stored.sizeBytes,
      status: "en_attente",
      rejectionReason: null,
      createdAt: new Date(nowMs).toISOString(),
    },
  }
}

export async function listOrdersAdmin(db: OrdersDatabase): Promise<PublicOrder[]> {
  const rows = await db.select().from(orders).orderBy(asc(orders.createdAtMs))
  const list: PublicOrder[] = []
  for (const row of rows) {
    const loaded = await loadPublicOrder(db, row.id)
    if (loaded) list.push(loaded)
  }
  return list
}

export async function reviewProofAdmin(
  db: OrdersDatabase,
  input: { proofId: string; decision: "acceptee" | "rejetee"; rejectionReason?: string },
  actorEmail: string,
  nowMs: number,
): Promise<OrderProofItem | null> {
  const [existing] = await db
    .select()
    .from(paymentProofs)
    .where(eq(paymentProofs.id, input.proofId))
  if (!existing) return null

  const reason =
    input.decision === "rejetee" ? input.rejectionReason?.trim() || "Non précisé" : null
  await db
    .update(paymentProofs)
    .set({
      status: input.decision,
      rejectionReason: reason,
      reviewedAtMs: nowMs,
    })
    .where(eq(paymentProofs.id, input.proofId))

  await recordAuditLog(db, {
    action: `proof.${input.decision}`,
    entityType: "payment_proof",
    entityId: existing.id,
    actorEmail,
    details: { decision: input.decision },
    nowMs,
  })

  return {
    id: existing.id,
    mimeType: existing.mimeType,
    sizeBytes: existing.sizeBytes,
    status: input.decision,
    rejectionReason: reason,
    createdAt: new Date(existing.createdAtMs).toISOString(),
  }
}

export type TransitionOrderResult =
  { ok: true; order: PublicOrder } | { ok: false; reason: "not_found" | "invalid_transition" }

export async function transitionOrderStatusAdmin(
  db: OrdersDatabase,
  input: {
    id: string
    status: OrderStatus
    carrier?: string
    carrierTrackingNumber?: string
    note?: string
  },
  actorEmail: string,
  nowMs: number,
): Promise<TransitionOrderResult> {
  const [existing] = await db.select().from(orders).where(eq(orders.id, input.id))
  if (!existing) return { ok: false, reason: "not_found" }

  const fromStatus = existing.status as OrderStatus
  if (!canTransitionOrderStatus(fromStatus, input.status)) {
    return { ok: false, reason: "invalid_transition" }
  }

  await db
    .update(orders)
    .set({
      status: input.status,
      carrier: input.carrier?.trim() || existing.carrier,
      carrierTrackingNumber: input.carrierTrackingNumber?.trim() || existing.carrierTrackingNumber,
      shippingNote: input.note?.trim() || existing.shippingNote,
      updatedAtMs: nowMs,
    })
    .where(eq(orders.id, existing.id))

  await db.insert(orderStatusHistory).values({
    id: randomUUID(),
    orderId: existing.id,
    fromStatus,
    toStatus: input.status,
    actorEmail,
    note: input.note?.trim() || null,
    createdAtMs: nowMs,
  })

  await recordAuditLog(db, {
    action: "order.status_changed",
    entityType: "order",
    entityId: existing.orderNumber,
    actorEmail,
    details: { from: fromStatus, to: input.status },
    nowMs,
  })

  const loaded = await loadPublicOrder(db, existing.id)
  if (!loaded) return { ok: false, reason: "not_found" }
  return { ok: true, order: loaded }
}

export async function regenerateOrderTrackingCodeAdmin(
  db: OrdersDatabase,
  orderId: string,
  actorEmail: string,
  nowMs: number,
): Promise<{ orderNumber: string; trackingCode: string } | null> {
  const [existing] = await db.select().from(orders).where(eq(orders.id, orderId))
  if (!existing) return null

  const newCode = generateOrderTrackingCode()
  const newHash = hashOrderTrackingCode(newCode)

  await db
    .update(orders)
    .set({ trackingCodeHash: newHash, updatedAtMs: nowMs })
    .where(eq(orders.id, existing.id))

  await recordAuditLog(db, {
    action: "order.tracking_code_regenerated",
    entityType: "order",
    entityId: existing.orderNumber,
    actorEmail,
    nowMs,
  })

  return { orderNumber: existing.orderNumber, trackingCode: newCode }
}

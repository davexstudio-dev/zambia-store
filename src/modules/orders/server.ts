import "server-only"

import { createHash, createHmac, randomUUID } from "node:crypto"
import { and, asc, desc, eq, sql } from "drizzle-orm"

import {
  orderLines,
  orderNumberSeq,
  orderStatusHistory,
  orders,
  paymentProofs,
  products,
  savRequests,
} from "@/db/schema"
import type { Db } from "@/db/types"
import type { Locale } from "@/lib/i18n/config"
import { recordAuditLog } from "@/modules/audit/server"
import {
  type AllowedCombination,
  type CatalogOption,
  calculateLinePrice,
  offersColor,
  PricingError,
} from "@/modules/catalog/domain"
import { listPublicColors } from "@/modules/colors/server"
import { enqueueEmail } from "@/modules/jobs/queue"
import {
  generateOrderTrackingCode,
  hashOrderTrackingCode,
  verifyOrderTrackingCode,
} from "@/modules/orders/tracking-code"
import type { ProofStoragePort } from "@/server/storage/proof-port"
import {
  canTransitionOrderStatus,
  MAX_PROOF_BYTES,
  MAX_PROOFS_PER_ORDER,
  type OrderProofItem,
  type OrderStatus,
  type ProofStatus,
  type PublicOrder,
  sniffProofMimeType,
} from "./domain"

export type OrdersDatabase = Db

export type CreateOrderLineInput = {
  productId: string
  colorId?: string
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
  | { ok: false; reason: "not_found" | "invalid_combination" | "key_reused"; message: string }

async function loadPublicOrder(db: Db, orderId: string): Promise<PublicOrder | null> {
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

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex")

/**
 * The tracking code is derived from the client's secret idempotency key, so a replayed
 * request (lost response) receives the same code while nothing reversible is stored.
 */
function deriveTrackingCode(idempotencyKey: string, orderId: string): string {
  return createHmac("sha256", idempotencyKey)
    .update(`order:${orderId}`)
    .digest("base64url")
    .slice(0, 16)
}

function fingerprint(input: CreateOrderInput): string {
  return sha256(
    JSON.stringify([
      input.customerName.trim(),
      input.customerPhone.trim(),
      input.deliveryAddress.trim(),
      input.customerEmail?.trim() ?? "",
      input.locale,
      input.lines.map((l) => [
        l.productId,
        l.colorId ?? "",
        l.materialId,
        l.styleId,
        l.size,
        l.quantity,
      ]),
    ]),
  )
}

async function replayOrder(
  db: Db,
  input: CreateOrderInput,
  key: string,
): Promise<CreateOrderResult | null> {
  const [existing] = await db
    .select()
    .from(orders)
    .where(eq(orders.idempotencyKey, sha256(key)))
  if (!existing) return null
  if (existing.requestFingerprint !== fingerprint(input)) {
    return { ok: false, reason: "key_reused", message: "Clé d'idempotence déjà utilisée." }
  }
  const loaded = await loadPublicOrder(db, existing.id)
  if (!loaded) return null
  const derived = deriveTrackingCode(key, existing.id)
  return {
    ok: true,
    id: loaded.id,
    orderNumber: loaded.orderNumber,
    // Empty once the administrator has issued another code.
    trackingCode: verifyOrderTrackingCode(derived, existing.trackingCodeHash) ? derived : "",
    status: loaded.status,
    totalFcfa: loaded.totalFcfa,
    createdAt: loaded.createdAt,
    lines: loaded.lines,
  }
}

async function priceLines(db: Db, input: CreateOrderInput) {
  const validatedColors = await listPublicColors(db, input.locale)
  const priced: Array<PublicOrder["lines"][number] & { productId: string }> = []

  for (const line of input.lines) {
    const color = validatedColors.find((c) => c.id === line.colorId)
    // Without any validated colour the shop sells a single "Standard" colour.
    if (validatedColors.length > 0 ? !color : line.colorId !== undefined) {
      return { ok: false, reason: "invalid_combination", message: "Couleur indisponible." } as const
    }

    const [product] = await db.select().from(products).where(eq(products.id, line.productId))
    if (!product?.isPublished) {
      return {
        ok: false,
        reason: "not_found",
        message: "Produit introuvable ou non publié.",
      } as const
    }

    const colorIds = JSON.parse(product.colorIdsJson) as string[]
    if (color && !offersColor({ colorIds }, color.id)) {
      return { ok: false, reason: "invalid_combination", message: "Couleur indisponible." } as const
    }

    const materials = JSON.parse(product.materialsJson) as CatalogOption[]
    const styles = JSON.parse(product.stylesJson) as CatalogOption[]
    const sizes = JSON.parse(product.sizesJson) as string[]
    const allowedCombinations = JSON.parse(product.allowedCombinationsJson) as AllowedCombination[]

    try {
      const price = calculateLinePrice(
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
      priced.push({
        productId: product.id,
        productName: input.locale === "en" ? product.nameEn : product.nameFr,
        colorLabel: color?.label ?? "Standard",
        materialLabel:
          (input.locale === "en" ? material?.labelEn : material?.labelFr) ?? line.materialId,
        styleLabel: (input.locale === "en" ? style?.labelEn : style?.labelFr) ?? line.styleId,
        size: line.size,
        quantity: line.quantity,
        unitPriceFcfa: price.unitPriceFcfa,
        lineTotalFcfa: price.lineTotalFcfa,
      })
    } catch (error) {
      if (error instanceof PricingError) {
        return { ok: false, reason: "invalid_combination", message: error.message } as const
      }
      throw error
    }
  }
  return { ok: true, lines: priced } as const
}

export async function createOrder(
  db: Db,
  input: CreateOrderInput,
  nowMs: number,
): Promise<CreateOrderResult> {
  const key = input.idempotencyKey.trim()
  const replay = await replayOrder(db, input, key)
  if (replay) return replay

  const priced = await priceLines(db, input)
  if (!priced.ok) return priced
  const totalFcfa = priced.lines.reduce((sum, line) => sum + line.lineTotalFcfa, 0)

  const orderId = randomUUID()
  const year = new Date(nowMs).getUTCFullYear()
  const trackingCode = deriveTrackingCode(key, orderId)
  const customerEmail = input.customerEmail?.trim() || null

  const orderNumber = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(orders)
      .values({
        id: orderId,
        orderNumber: sql`(SELECT ${`ZB-${year}-`}::text || lpad(n::text, greatest(length(n::text), 4), '0') FROM nextval(${orderNumberSeq.seqName}::regclass) AS n)`,
        idempotencyKey: sha256(key),
        requestFingerprint: fingerprint(input),
        trackingCodeHash: hashOrderTrackingCode(trackingCode),
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        deliveryAddress: input.deliveryAddress.trim(),
        customerEmail,
        locale: input.locale,
        status: "recue",
        totalFcfa,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      })
      .onConflictDoNothing({ target: orders.idempotencyKey })
      .returning({ orderNumber: orders.orderNumber })
    if (!inserted) return null

    await tx
      .insert(orderLines)
      .values(priced.lines.map((line) => ({ id: randomUUID(), orderId, ...line })))
    await enqueueEmail(
      tx,
      { event: "admin_new_order", recipient: "admin", entityId: orderId, orderId },
      nowMs,
    )
    if (customerEmail) {
      await enqueueEmail(
        tx,
        { event: "order_received", recipient: "customer", entityId: orderId, orderId },
        nowMs,
      )
    }
    return inserted.orderNumber
  })

  if (orderNumber === null) {
    // A concurrent request with the same key won the insert.
    const winner = await replayOrder(db, input, key)
    if (!winner) throw new Error("Idempotent order creation failed.")
    return winner
  }

  return {
    ok: true,
    id: orderId,
    orderNumber,
    trackingCode,
    status: "recue",
    totalFcfa,
    createdAt: new Date(nowMs).toISOString(),
    lines: priced.lines.map(({ productId: _productId, ...rest }) => rest),
  }
}

export async function lookupOrderByCode(
  db: Db,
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

/** A new proof is accepted only while the order awaits payment and nothing is pending. */
async function canAddProof(db: Db, orderId: string, status: string): Promise<boolean> {
  if (status !== "recue") return false
  const proofs = await db
    .select({ status: paymentProofs.status })
    .from(paymentProofs)
    .where(eq(paymentProofs.orderId, orderId))
  return (
    proofs.length < MAX_PROOFS_PER_ORDER &&
    !proofs.some((p) => p.status === "en_attente" || p.status === "acceptee")
  )
}

export type RequestProofResult =
  | { ok: true; upload: { objectKey: string; uploadUrl: string } }
  | { ok: false; reason: "unauthorized" | "closed" }

export async function requestProofUpload(
  db: Db,
  proofStorage: ProofStoragePort,
  orderNumber: string,
  trackingCode: string,
): Promise<RequestProofResult> {
  const order = await lookupOrderByCode(db, orderNumber, trackingCode)
  if (!order) return { ok: false, reason: "unauthorized" }
  if (!(await canAddProof(db, order.id, order.status))) return { ok: false, reason: "closed" }
  return { ok: true, upload: await proofStorage.createSignedUploadUrl(order.id) }
}

export type ConfirmProofResult =
  | { ok: true; proof: OrderProofItem }
  | { ok: false; reason: "unauthorized" | "invalid_file" | "not_found" | "closed" }

function mapProof(row: typeof paymentProofs.$inferSelect): OrderProofItem {
  return {
    id: row.id,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    status: row.status as ProofStatus,
    rejectionReason: row.rejectionReason,
    createdAt: new Date(row.createdAtMs).toISOString(),
  }
}

export async function confirmProofUpload(
  db: Db,
  proofStorage: ProofStoragePort,
  input: { orderNumber: string; trackingCode: string; objectKey: string },
  nowMs: number,
): Promise<ConfirmProofResult> {
  const order = await lookupOrderByCode(db, input.orderNumber, input.trackingCode)
  if (!order) return { ok: false, reason: "unauthorized" }

  // Never read, attach or delete an object that was not issued for this order.
  const prefix = `proofs/${order.id}/`
  const name = input.objectKey.slice(prefix.length)
  if (!input.objectKey.startsWith(prefix) || !/^[A-Za-z0-9-]+$/.test(name)) {
    return { ok: false, reason: "not_found" }
  }

  const [existing] = await db
    .select()
    .from(paymentProofs)
    .where(eq(paymentProofs.objectKey, input.objectKey))
  if (existing) return { ok: true, proof: mapProof(existing) }

  if (!(await canAddProof(db, order.id, order.status))) return { ok: false, reason: "closed" }

  const stored = await proofStorage.readObjectHeader(input.objectKey)
  if (!stored) return { ok: false, reason: "not_found" }

  const mimeType = sniffProofMimeType(stored.header)
  if (!mimeType || stored.sizeBytes <= 0 || stored.sizeBytes > MAX_PROOF_BYTES) {
    await proofStorage.deleteObject(input.objectKey)
    return { ok: false, reason: "invalid_file" }
  }

  return db.transaction(async (tx): Promise<ConfirmProofResult> => {
    const [locked] = await tx.select().from(orders).where(eq(orders.id, order.id)).for("update")
    if (!locked || !(await canAddProof(tx, order.id, locked.status))) {
      return { ok: false, reason: "closed" }
    }
    const [row] = await tx
      .insert(paymentProofs)
      .values({
        id: randomUUID(),
        orderId: order.id,
        objectKey: input.objectKey,
        mimeType,
        sizeBytes: stored.sizeBytes,
        status: "en_attente",
        createdAtMs: nowMs,
      })
      .returning()
    if (!row) throw new Error("Proof insert failed.")
    await enqueueEmail(
      tx,
      { event: "admin_proof_pending", recipient: "admin", entityId: row.id, orderId: order.id },
      nowMs,
    )
    if (locked.customerEmail) {
      await enqueueEmail(
        tx,
        { event: "proof_received", recipient: "customer", entityId: row.id, orderId: order.id },
        nowMs,
      )
    }
    return { ok: true, proof: mapProof(row) }
  })
}

export async function createProofDownloadUrl(
  db: Db,
  proofStorage: ProofStoragePort,
  proofId: string,
): Promise<string | null> {
  const [proof] = await db.select().from(paymentProofs).where(eq(paymentProofs.id, proofId))
  return proof ? proofStorage.createSignedDownloadUrl(proof.objectKey) : null
}

export async function listOrdersAdmin(db: Db): Promise<PublicOrder[]> {
  const rows = await db.select().from(orders).orderBy(asc(orders.createdAtMs))
  const list: PublicOrder[] = []
  for (const row of rows) {
    const loaded = await loadPublicOrder(db, row.id)
    if (loaded) list.push(loaded)
  }
  return list
}

export type ReviewProofResult =
  { ok: true; proof: OrderProofItem } | { ok: false; reason: "not_found" | "already_processed" }

export async function reviewProofAdmin(
  db: Db,
  input: { proofId: string; decision: "acceptee" | "rejetee"; rejectionReason?: string },
  actorEmail: string,
  nowMs: number,
): Promise<ReviewProofResult> {
  return db.transaction(async (tx): Promise<ReviewProofResult> => {
    const [existing] = await tx
      .select()
      .from(paymentProofs)
      .where(eq(paymentProofs.id, input.proofId))
    if (!existing) return { ok: false, reason: "not_found" }

    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, existing.orderId))
      .for("update")
    if (order?.status !== "recue") return { ok: false, reason: "already_processed" }

    const reason =
      input.decision === "rejetee" ? input.rejectionReason?.trim() || "Non précisé" : null
    const [updated] = await tx
      .update(paymentProofs)
      .set({ status: input.decision, rejectionReason: reason, reviewedAtMs: nowMs })
      .where(and(eq(paymentProofs.id, input.proofId), eq(paymentProofs.status, "en_attente")))
      .returning()
    if (!updated) return { ok: false, reason: "already_processed" }

    await recordAuditLog(tx, {
      action: `proof.${input.decision}`,
      entityType: "payment_proof",
      entityId: existing.id,
      actorEmail,
      details: { decision: input.decision },
      nowMs,
    })
    if (order.customerEmail) {
      await enqueueEmail(
        tx,
        {
          event: input.decision === "acceptee" ? "proof_accepted" : "proof_rejected",
          recipient: "customer",
          entityId: existing.id,
          orderId: order.id,
          proofId: existing.id,
        },
        nowMs,
      )
    }
    return { ok: true, proof: mapProof(updated) }
  })
}

export type TransitionOrderInput = {
  id: string
  status: OrderStatus
  carrier?: string
  carrierTrackingNumber?: string
  note?: string
}

export type TransitionOrderResult =
  { ok: true; order: PublicOrder } | { ok: false; reason: "not_found" | "invalid_transition" }

/** The only writer of order statuses; callers hold a lock on `existing` in the same transaction. */
async function applyTransition(
  tx: Db,
  existing: typeof orders.$inferSelect,
  input: TransitionOrderInput,
  actorEmail: string,
  nowMs: number,
): Promise<boolean> {
  const fromStatus = existing.status as OrderStatus
  if (!canTransitionOrderStatus(fromStatus, input.status)) return false

  const carrier = input.carrier?.trim() || existing.carrier
  if (input.status === "en_suivi" && !carrier) return false
  if (input.status === "validee") {
    const [accepted] = await tx
      .select({ id: paymentProofs.id })
      .from(paymentProofs)
      .where(and(eq(paymentProofs.orderId, existing.id), eq(paymentProofs.status, "acceptee")))
    if (!accepted) return false
  }

  const [updated] = await tx
    .update(orders)
    .set({
      status: input.status,
      carrier,
      carrierTrackingNumber: input.carrierTrackingNumber?.trim() || existing.carrierTrackingNumber,
      shippingNote: input.note?.trim() || existing.shippingNote,
      cancelledAtMs: input.status === "annulee" ? nowMs : existing.cancelledAtMs,
      updatedAtMs: nowMs,
    })
    .where(and(eq(orders.id, existing.id), eq(orders.status, fromStatus)))
    .returning({ id: orders.id })
  if (!updated) return false

  await tx.insert(orderStatusHistory).values({
    id: randomUUID(),
    orderId: existing.id,
    fromStatus,
    toStatus: input.status,
    actorEmail,
    note: input.note?.trim() || null,
    createdAtMs: nowMs,
  })
  await recordAuditLog(tx, {
    action: "order.status_changed",
    entityType: "order",
    entityId: existing.orderNumber,
    actorEmail,
    details: { from: fromStatus, to: input.status },
    nowMs,
  })

  if (existing.customerEmail) {
    const event = {
      validee: "order_validated",
      en_suivi: "order_shipped",
      annulee: "order_cancelled",
    } as const
    if (input.status !== "recue") {
      await enqueueEmail(
        tx,
        {
          event: event[input.status],
          recipient: "customer",
          entityId: existing.id,
          orderId: existing.id,
        },
        nowMs,
      )
    }
  }
  return true
}

export async function transitionOrderStatusAdmin(
  db: Db,
  input: TransitionOrderInput,
  actorEmail: string,
  nowMs: number,
): Promise<TransitionOrderResult> {
  return db.transaction(async (tx): Promise<TransitionOrderResult> => {
    const [existing] = await tx.select().from(orders).where(eq(orders.id, input.id)).for("update")
    if (!existing) return { ok: false, reason: "not_found" }
    if (!(await applyTransition(tx, existing, input, actorEmail, nowMs))) {
      return { ok: false, reason: "invalid_transition" }
    }
    const order = await loadPublicOrder(tx, existing.id)
    return order ? { ok: true, order } : { ok: false, reason: "not_found" }
  })
}

/** Cancels an order still unpaid after the delay; a pending or accepted proof keeps it open. */
export async function expireOrder(db: Db, orderId: string, nowMs: number): Promise<void> {
  await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update")
    if (existing?.status !== "recue") return
    const proofs = await tx.select().from(paymentProofs).where(eq(paymentProofs.orderId, orderId))
    if (proofs.some((p) => p.status === "en_attente" || p.status === "acceptee")) return
    await applyTransition(tx, existing, { id: orderId, status: "annulee" }, "system", nowMs)
  })
}

/** Erases the personal data of a cancelled order, its proof files and linked requests. */
export async function anonymizeOrder(
  db: Db,
  proofStorage: ProofStoragePort,
  orderId: string,
  nowMs: number,
): Promise<void> {
  const [existing] = await db.select().from(orders).where(eq(orders.id, orderId))
  if (existing?.status !== "annulee" || existing.anonymizedAtMs) return

  const proofs = await db.select().from(paymentProofs).where(eq(paymentProofs.orderId, orderId))
  // Files first: if a deletion fails the job is retried with the keys still recorded.
  for (const proof of proofs) await proofStorage.deleteObject(proof.objectKey)

  await db.transaction(async (tx) => {
    await tx.delete(paymentProofs).where(eq(paymentProofs.orderId, orderId))
    await tx
      .update(orderStatusHistory)
      .set({ note: null })
      .where(eq(orderStatusHistory.orderId, orderId))
    await tx
      .update(savRequests)
      .set({ email: null })
      .where(eq(savRequests.orderNumber, existing.orderNumber))
    await tx
      .update(orders)
      .set({
        customerName: "Anonyme",
        customerPhone: "0000000000",
        deliveryAddress: "Anonymisée",
        customerEmail: null,
        shippingNote: null,
        carrierTrackingNumber: null,
        anonymizedAtMs: nowMs,
        updatedAtMs: nowMs,
      })
      .where(eq(orders.id, orderId))
  })
}

export async function regenerateOrderTrackingCodeAdmin(
  db: Db,
  orderId: string,
  actorEmail: string,
  nowMs: number,
): Promise<{ orderNumber: string; trackingCode: string } | null> {
  const [existing] = await db.select().from(orders).where(eq(orders.id, orderId))
  if (!existing) return null

  const newCode = generateOrderTrackingCode()
  const newHash = hashOrderTrackingCode(newCode)

  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({ trackingCodeHash: newHash, updatedAtMs: nowMs })
      .where(eq(orders.id, existing.id))
    await recordAuditLog(tx, {
      action: "order.tracking_code_regenerated",
      entityType: "order",
      entityId: existing.orderNumber,
      actorEmail,
      nowMs,
    })
  })

  return { orderNumber: existing.orderNumber, trackingCode: newCode }
}

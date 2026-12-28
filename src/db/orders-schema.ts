import { bigint, integer, pgSequence, pgTable, text } from "drizzle-orm/pg-core"

export const orderNumberSeq = pgSequence("order_number_seq")

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  trackingCodeHash: text("tracking_code_hash").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  deliveryAddress: text("delivery_address").notNull(),
  customerEmail: text("customer_email"),
  locale: text("locale").notNull().default("fr"),
  status: text("status").notNull().default("recue"),
  totalFcfa: integer("total_fcfa").notNull(),
  carrier: text("carrier"),
  carrierTrackingNumber: text("carrier_tracking_number"),
  shippingNote: text("shipping_note"),
  /** Hash of the creation payload: a replayed idempotency key must carry the same request. */
  requestFingerprint: text("request_fingerprint"),
  cancelledAtMs: bigint("cancelled_at_ms", { mode: "number" }),
  anonymizedAtMs: bigint("anonymized_at_ms", { mode: "number" }),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
  updatedAtMs: bigint("updated_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export const orderLines = pgTable("order_lines", {
  id: text("id").primaryKey(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull(),
  productName: text("product_name").notNull(),
  colorLabel: text("color_label").notNull(),
  materialLabel: text("material_label").notNull(),
  styleLabel: text("style_label").notNull(),
  size: text("size").notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceFcfa: integer("unit_price_fcfa").notNull(),
  lineTotalFcfa: integer("line_total_fcfa").notNull(),
}).enableRLS()

export const paymentProofs = pgTable("payment_proofs", {
  id: text("id").primaryKey(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  objectKey: text("object_key").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  status: text("status").notNull().default("en_attente"),
  rejectionReason: text("rejection_reason"),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
  reviewedAtMs: bigint("reviewed_at_ms", { mode: "number" }),
}).enableRLS()

export const orderStatusHistory = pgTable("order_status_history", {
  id: text("id").primaryKey(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  fromStatus: text("from_status").notNull(),
  toStatus: text("to_status").notNull(),
  actorEmail: text("actor_email").notNull(),
  note: text("note"),
  createdAtMs: bigint("created_at_ms", { mode: "number" }).notNull(),
}).enableRLS()

export type OrderRow = typeof orders.$inferSelect
export type OrderLineRow = typeof orderLines.$inferSelect
export type PaymentProofRow = typeof paymentProofs.$inferSelect
export type OrderStatusHistoryRow = typeof orderStatusHistory.$inferSelect

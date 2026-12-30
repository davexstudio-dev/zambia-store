import { z } from "zod"

import { MAX_ORDER_LINES } from "@/modules/orders/domain"

import { base } from "./base"

export const MAX_LINE_QUANTITY = 50

const orderStatusSchema = z.enum(["recue", "validee", "en_suivi", "annulee"])
const proofStatusSchema = z.enum(["en_attente", "acceptee", "rejetee"])

const orderLineSnapshotSchema = z.object({
  productName: z.string(),
  colorLabel: z.string(),
  materialLabel: z.string(),
  styleLabel: z.string(),
  size: z.string(),
  quantity: z.number().int().positive(),
  unitPriceFcfa: z.number().int().nonnegative(),
  lineTotalFcfa: z.number().int().nonnegative(),
})

const orderProofSchema = z.object({
  id: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  status: proofStatusSchema,
  rejectionReason: z.string().nullable(),
  createdAt: z.string(),
})

const paymentMethodSchema = z.object({
  id: z.enum(["wave", "orange_money", "mtn_momo", "virement"]),
  label: z.string(),
  accountLabel: z.string(),
  value: z.string(),
  isDemo: z.boolean(),
})

const publicOrderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  deliveryAddress: z.string(),
  status: orderStatusSchema,
  totalFcfa: z.number().int().nonnegative(),
  carrier: z.string().nullable(),
  carrierTrackingNumber: z.string().nullable(),
  shippingNote: z.string().nullable(),
  lines: z.array(orderLineSnapshotSchema),
  proofs: z.array(orderProofSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const ordersContract = {
  create: base
    .route({ method: "POST", path: "/orders", summary: "Créer une commande sans compte" })
    .input(
      z.object({
        idempotencyKey: z.string().min(16).max(120),
        customerName: z.string().min(2).max(120),
        customerPhone: z.string().min(6).max(40),
        deliveryAddress: z.string().min(5).max(300),
        customerEmail: z.email().max(200).optional(),
        locale: z.enum(["fr", "en"]).default("fr"),
        lines: z
          .array(
            z.object({
              productId: z.string().min(1).max(64),
              colorId: z.string().min(1).max(64).optional(),
              materialId: z.string().min(1).max(64),
              styleId: z.string().min(1).max(64),
              size: z.string().min(1).max(16),
              quantity: z.number().int().positive().max(MAX_LINE_QUANTITY),
            }),
          )
          .min(1)
          .max(MAX_ORDER_LINES),
      }),
    )
    .output(
      z.object({
        id: z.string(),
        orderNumber: z.string(),
        trackingCode: z.string(),
        status: orderStatusSchema,
        totalFcfa: z.number().int().nonnegative(),
        createdAt: z.string(),
        lines: z.array(orderLineSnapshotSchema),
      }),
    ),

  lookup: base
    .route({ method: "POST", path: "/orders/lookup", summary: "Consulter une commande" })
    .input(
      z.object({
        orderNumber: z.string().min(1).max(40),
        trackingCode: z.string().min(1).max(80),
      }),
    )
    .output(
      publicOrderSchema.extend({
        // Vide hors attente de paiement, et quand une coordonnée est illisible.
        paymentMethods: z.array(paymentMethodSchema),
        paymentUnavailable: z.boolean(),
      }),
    ),

  requestProofUpload: base
    .route({ method: "POST", path: "/orders/proof/upload-url", summary: "URL signée pour preuve" })
    .input(
      z.object({
        orderNumber: z.string().min(1).max(40),
        trackingCode: z.string().min(1).max(80),
      }),
    )
    .output(
      z.object({
        objectKey: z.string(),
        uploadUrl: z.string(),
      }),
    ),

  confirmProofUpload: base
    .route({ method: "POST", path: "/orders/proof/confirm", summary: "Valider le dépôt de preuve" })
    .input(
      z.object({
        orderNumber: z.string().min(1).max(40),
        trackingCode: z.string().min(1).max(80),
        objectKey: z.string().min(1).max(200),
      }),
    )
    .output(orderProofSchema),

  adminList: base
    .route({ method: "GET", path: "/admin/orders", summary: "Commandes (plus anciennes d'abord)" })
    .output(z.array(publicOrderSchema)),

  adminReviewProof: base
    .route({
      method: "PATCH",
      path: "/admin/orders/proof",
      summary: "Valider ou rejeter une preuve",
    })
    .input(
      z.object({
        proofId: z.string().min(1),
        decision: z.enum(["acceptee", "rejetee"]),
        rejectionReason: z.string().max(300).optional(),
      }),
    )
    .output(orderProofSchema),

  adminProofUrl: base
    .route({
      method: "POST",
      path: "/admin/orders/proof/url",
      summary: "Adresse signée et temporaire d'une preuve",
    })
    .input(z.object({ proofId: z.string().min(1) }))
    .output(z.object({ url: z.string() })),

  adminTransition: base
    .route({ method: "PATCH", path: "/admin/orders/status", summary: "Transition d'état commande" })
    .input(
      z.object({
        id: z.string().min(1),
        status: orderStatusSchema,
        carrier: z.string().max(100).optional(),
        carrierTrackingNumber: z.string().max(100).optional(),
        note: z.string().max(500).optional(),
      }),
    )
    .output(publicOrderSchema),

  adminRegenerateTrackingCode: base
    .route({
      method: "POST",
      path: "/admin/orders/regenerate-code",
      summary: "Régénérer le code de suivi (affiché une seule fois)",
    })
    .input(z.object({ id: z.string().min(1) }))
    .output(
      z.object({
        orderNumber: z.string(),
        trackingCode: z.string(),
      }),
    ),
}

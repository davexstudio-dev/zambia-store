import { z } from "zod"

import { base } from "./base"

const orderStatusSchema = z.enum(["recue", "validee", "en_suivi", "annulee"])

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

const publicOrderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  deliveryAddress: z.string(),
  status: orderStatusSchema,
  totalFcfa: z.number().int().nonnegative(),
  lines: z.array(orderLineSnapshotSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const ordersContract = {
  create: base
    .route({ method: "POST", path: "/orders", summary: "Créer une commande sans compte" })
    .input(
      z.object({
        idempotencyKey: z.string().min(4).max(120),
        customerName: z.string().min(2).max(120),
        customerPhone: z.string().min(6).max(40),
        deliveryAddress: z.string().min(5).max(300),
        customerEmail: z.email().optional(),
        locale: z.enum(["fr", "en"]).default("fr"),
        lines: z
          .array(
            z.object({
              productId: z.string().min(1),
              colorLabel: z.string().min(1).max(80),
              materialId: z.string().min(1),
              styleId: z.string().min(1),
              size: z.string().min(1),
              quantity: z.number().int().positive(),
            }),
          )
          .min(1),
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
    .output(publicOrderSchema),
}

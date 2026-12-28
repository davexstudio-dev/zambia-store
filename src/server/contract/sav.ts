import { z } from "zod"

import { base } from "./base"

const savStatusSchema = z.enum(["ouverte", "en_cours", "resolue"])

const savMessageSchema = z.object({
  id: z.string(),
  authorRole: z.enum(["client", "admin"]),
  body: z.string(),
  createdAt: z.string(),
})

const savThreadSchema = z.object({
  id: z.string(),
  savNumber: z.string(),
  subject: z.string(),
  orderNumber: z.string().nullable(),
  status: savStatusSchema,
  messages: z.array(savMessageSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const savContract = {
  create: base
    .route({ method: "POST", path: "/sav", summary: "Créer une demande SAV" })
    .input(
      z.object({
        subject: z.string().min(2).max(120),
        message: z.string().min(5).max(2000),
        orderNumber: z.string().max(40).optional(),
        email: z.email().optional(),
      }),
    )
    .output(
      z.object({
        id: z.string(),
        savNumber: z.string(),
        trackingCode: z.string(),
        status: savStatusSchema,
      }),
    ),

  lookup: base
    .route({ method: "POST", path: "/sav/lookup", summary: "Consulter une demande SAV" })
    .input(
      z.object({
        savNumber: z.string().min(1).max(40),
        trackingCode: z.string().min(1).max(80),
      }),
    )
    .output(savThreadSchema),

  reply: base
    .route({ method: "POST", path: "/sav/reply", summary: "Répondre à une demande SAV" })
    .input(
      z.object({
        savNumber: z.string().min(1).max(40),
        trackingCode: z.string().min(1).max(80),
        body: z.string().min(1).max(2000),
      }),
    )
    .output(savThreadSchema),

  adminList: base
    .route({ method: "GET", path: "/admin/sav", summary: "Lister les demandes SAV" })
    .output(z.array(savThreadSchema)),

  adminReply: base
    .route({ method: "POST", path: "/admin/sav/reply", summary: "Répondre en admin au SAV" })
    .input(
      z.object({
        id: z.string().min(1),
        body: z.string().min(1).max(2000),
      }),
    )
    .output(savThreadSchema),

  adminTransition: base
    .route({ method: "PATCH", path: "/admin/sav/status", summary: "Changer l'état d'une demande" })
    .input(
      z.object({
        id: z.string().min(1),
        status: savStatusSchema,
      }),
    )
    .output(savThreadSchema),
}

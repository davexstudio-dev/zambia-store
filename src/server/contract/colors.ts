import { z } from "zod"

import { base } from "./base"

const localeSchema = z.enum(["fr", "en"])
const labelStatusSchema = z.enum(["proposee", "validee", "retiree"])
const hexSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Format attendu : #RRGGBB")

const publicColorSchema = z.object({
  id: z.string(),
  hex: z.string(),
  label: z.string(),
})

const colorLabelItemSchema = z.object({
  locale: localeSchema,
  label: z.string(),
  status: labelStatusSchema,
  updatedBy: z.string(),
  updatedAt: z.string(),
})

const colorHistoryItemSchema = z.object({
  id: z.string(),
  locale: localeSchema,
  label: z.string(),
  status: labelStatusSchema,
  actorEmail: z.string(),
  createdAt: z.string(),
})

const adminColorSchema = z.object({
  id: z.string(),
  hex: z.string(),
  labels: z.array(colorLabelItemSchema),
  history: z.array(colorHistoryItemSchema),
  createdAt: z.string(),
})

export const colorsContract = {
  listPublic: base
    .route({ method: "GET", path: "/colors", summary: "Couleurs validées dans une langue" })
    .input(z.object({ locale: localeSchema }))
    .output(z.array(publicColorSchema)),

  adminList: base
    .route({ method: "GET", path: "/admin/colors", summary: "Toutes les couleurs et historiques" })
    .output(z.array(adminColorSchema)),

  adminCreate: base
    .route({ method: "POST", path: "/admin/colors", summary: "Créer une couleur" })
    .input(
      z.object({
        hex: hexSchema,
        labels: z.object({
          fr: z.string().min(1).max(80).optional(),
          en: z.string().min(1).max(80).optional(),
        }),
      }),
    )
    .output(adminColorSchema),

  adminUpdateLabel: base
    .route({
      method: "PATCH",
      path: "/admin/colors/label",
      summary: "Modifier une appellation (renvoie en validation)",
    })
    .input(
      z.object({
        colorId: z.string().min(1),
        locale: localeSchema,
        label: z.string().min(1).max(80),
      }),
    )
    .output(adminColorSchema),

  adminSetLabelStatus: base
    .route({
      method: "PATCH",
      path: "/admin/colors/status",
      summary: "Valider, retirer ou proposer une appellation",
    })
    .input(
      z.object({
        colorId: z.string().min(1),
        locale: localeSchema,
        status: labelStatusSchema,
      }),
    )
    .output(adminColorSchema),
}

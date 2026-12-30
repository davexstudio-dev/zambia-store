import { z } from "zod"

import { PRODUCT_CATEGORIES } from "@/modules/catalog/domain"

import { base } from "./base"

const localeSchema = z.enum(["fr", "en"])
const categorySchema = z.enum(PRODUCT_CATEGORIES)
const sortSchema = z.enum(["price_asc", "price_desc", "newest"])

const optionSchema = z.object({
  id: z.string().min(1),
  labelFr: z.string().min(1),
  labelEn: z.string().min(1),
  supplementFcfa: z.number().int().nonnegative(),
  gsm: z.number().int().min(50).max(999).optional(),
})

// Chemin d'un fichier du site : aucune image distante.
const photoPathSchema = z.string().regex(/^\/(?!\/)(?!.*\.\.)[\w./-]+\.(jpe?g|png|webp|avif)$/i)
const photosSchema = z.object({
  front: photoPathSchema.optional(),
  back: photoPathSchema.optional(),
  side: photoPathSchema.optional(),
  detail: photoPathSchema.optional(),
})

/** Teintes proposées par le produit ; liste vide : toutes les teintes validées. */
const colorIdsSchema = z.array(z.string().min(1).max(64)).max(50)

const comboSchema = z.object({
  materialId: z.string().min(1),
  styleId: z.string().min(1),
  size: z.string().min(1),
})

const publicSummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  category: categorySchema,
  basePriceFcfa: z.number().int().nonnegative(),
  isDemo: z.boolean(),
})

const publicDetailSchema = publicSummarySchema.extend({
  materials: z.array(optionSchema),
  styles: z.array(optionSchema),
  sizes: z.array(z.string()),
  allowedCombinations: z.array(comboSchema),
  photos: photosSchema.optional(),
  colorIds: colorIdsSchema.optional(),
})

const adminProductSchema = z.object({
  id: z.string(),
  slug: z.string(),
  nameFr: z.string(),
  nameEn: z.string(),
  descriptionFr: z.string(),
  descriptionEn: z.string(),
  category: categorySchema,
  basePriceFcfa: z.number().int().nonnegative(),
  isPublished: z.boolean(),
  isDemo: z.boolean(),
  materials: z.array(optionSchema),
  styles: z.array(optionSchema),
  sizes: z.array(z.string()),
  allowedCombinations: z.array(comboSchema),
  photos: photosSchema.optional(),
  colorIds: colorIdsSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const productInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  nameFr: z.string().min(2).max(120),
  nameEn: z.string().min(2).max(120),
  descriptionFr: z.string().min(5).max(1000),
  descriptionEn: z.string().min(5).max(1000),
  category: categorySchema,
  basePriceFcfa: z.number().int().positive(),
  isDemo: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  materials: z.array(optionSchema).min(1),
  styles: z.array(optionSchema).min(1),
  sizes: z.array(z.string().min(1)).min(1),
  allowedCombinations: z.array(comboSchema).min(1),
  photos: photosSchema.optional(),
  colorIds: colorIdsSchema.optional(),
})

export const catalogContract = {
  listPublic: base
    .route({ method: "GET", path: "/catalog", summary: "Catalogue public" })
    .input(
      z.object({
        locale: localeSchema,
        category: categorySchema.optional(),
        sort: sortSchema.optional(),
        styleId: z.string().max(64).optional(),
        materialId: z.string().max(64).optional(),
        colorId: z.string().max(64).optional(),
        maxPriceFcfa: z.number().int().nonnegative().optional(),
      }),
    )
    .output(z.array(publicSummarySchema)),

  listDetails: base
    .route({ method: "GET", path: "/catalog/details", summary: "Catalogue public détaillé" })
    .input(z.object({ locale: localeSchema }))
    .output(z.array(publicDetailSchema)),

  getBySlug: base
    .route({ method: "GET", path: "/catalog/item", summary: "Détail d'un produit publié" })
    .input(z.object({ slug: z.string().min(1), locale: localeSchema }))
    .output(publicDetailSchema),

  adminList: base
    .route({ method: "GET", path: "/admin/products", summary: "Tous les produits" })
    .output(z.array(adminProductSchema)),

  adminCreate: base
    .route({ method: "POST", path: "/admin/products", summary: "Créer un produit" })
    .input(productInputSchema)
    .output(adminProductSchema),

  adminUpdate: base
    .route({ method: "PUT", path: "/admin/products", summary: "Modifier un produit" })
    .input(productInputSchema.extend({ id: z.string().min(1) }))
    .output(adminProductSchema),

  adminSetPublished: base
    .route({
      method: "PATCH",
      path: "/admin/products/published",
      summary: "Publier ou dépublier un produit",
    })
    .input(z.object({ id: z.string().min(1), published: z.boolean() }))
    .output(adminProductSchema),
}

import "server-only"

import { randomUUID } from "node:crypto"
import { asc, desc, eq } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { type ProductRow, products } from "@/db/schema"
import type { Locale } from "@/lib/i18n/config"
import { recordAuditLog } from "@/modules/audit/server"
import type {
  AdminProduct,
  AllowedCombination,
  CatalogOption,
  ProductCategory,
  PublicProductDetail,
  PublicProductSummary,
} from "./domain"

export type CatalogDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select" | "update"
>

export type CatalogSort = "price_asc" | "price_desc" | "newest"

function mapAdminProduct(row: ProductRow): AdminProduct {
  return {
    id: row.id,
    slug: row.slug,
    nameFr: row.nameFr,
    nameEn: row.nameEn,
    descriptionFr: row.descriptionFr,
    descriptionEn: row.descriptionEn,
    category: row.category as ProductCategory,
    basePriceFcfa: row.basePriceFcfa,
    isPublished: row.isPublished,
    isDemo: row.isDemo,
    materials: JSON.parse(row.materialsJson) as CatalogOption[],
    styles: JSON.parse(row.stylesJson) as CatalogOption[],
    sizes: JSON.parse(row.sizesJson) as string[],
    allowedCombinations: JSON.parse(row.allowedCombinationsJson) as AllowedCombination[],
    createdAt: new Date(row.createdAtMs).toISOString(),
    updatedAt: new Date(row.updatedAtMs).toISOString(),
  }
}

function mapPublicSummary(row: ProductRow, locale: Locale): PublicProductSummary {
  return {
    id: row.id,
    slug: row.slug,
    name: locale === "en" ? row.nameEn : row.nameFr,
    description: locale === "en" ? row.descriptionEn : row.descriptionFr,
    category: row.category as ProductCategory,
    basePriceFcfa: row.basePriceFcfa,
    isDemo: row.isDemo,
  }
}

function mapPublicDetail(row: ProductRow, locale: Locale): PublicProductDetail {
  return {
    ...mapPublicSummary(row, locale),
    materials: JSON.parse(row.materialsJson) as CatalogOption[],
    styles: JSON.parse(row.stylesJson) as CatalogOption[],
    sizes: JSON.parse(row.sizesJson) as string[],
    allowedCombinations: JSON.parse(row.allowedCombinationsJson) as AllowedCombination[],
  }
}

export async function listPublicProducts(
  db: CatalogDatabase,
  options: { locale: Locale; category?: ProductCategory; sort?: CatalogSort },
): Promise<PublicProductSummary[]> {
  const orderBy =
    options.sort === "price_asc"
      ? asc(products.basePriceFcfa)
      : options.sort === "price_desc"
        ? desc(products.basePriceFcfa)
        : desc(products.createdAtMs)

  const rows = await db
    .select()
    .from(products)
    .where(eq(products.isPublished, true))
    .orderBy(orderBy)

  const filtered = options.category ? rows.filter((row) => row.category === options.category) : rows

  return filtered.map((row) => mapPublicSummary(row, options.locale))
}

export async function getPublicProductBySlug(
  db: CatalogDatabase,
  slug: string,
  locale: Locale,
): Promise<PublicProductDetail | null> {
  const [row] = await db.select().from(products).where(eq(products.slug, slug))
  if (!row?.isPublished) return null
  return mapPublicDetail(row, locale)
}

export async function listAdminProducts(db: CatalogDatabase): Promise<AdminProduct[]> {
  const rows = await db.select().from(products).orderBy(desc(products.createdAtMs))
  return rows.map(mapAdminProduct)
}

export type CreateProductInput = {
  slug: string
  nameFr: string
  nameEn: string
  descriptionFr: string
  descriptionEn: string
  category: ProductCategory
  basePriceFcfa: number
  isDemo?: boolean
  isPublished?: boolean
  materials: CatalogOption[]
  styles: CatalogOption[]
  sizes: string[]
  allowedCombinations: AllowedCombination[]
}

export async function createProduct(
  db: CatalogDatabase,
  input: CreateProductInput,
  actorEmail: string,
  nowMs: number,
): Promise<AdminProduct> {
  const id = randomUUID()
  const [row] = await db
    .insert(products)
    .values({
      id,
      slug: input.slug.trim().toLowerCase(),
      nameFr: input.nameFr.trim(),
      nameEn: input.nameEn.trim(),
      descriptionFr: input.descriptionFr.trim(),
      descriptionEn: input.descriptionEn.trim(),
      category: input.category,
      basePriceFcfa: input.basePriceFcfa,
      isPublished: input.isPublished ?? false,
      isDemo: input.isDemo ?? true,
      materialsJson: JSON.stringify(input.materials),
      stylesJson: JSON.stringify(input.styles),
      sizesJson: JSON.stringify(input.sizes),
      allowedCombinationsJson: JSON.stringify(input.allowedCombinations),
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    })
    .returning()

  if (!row) {
    throw new Error("Impossible de créer le produit.")
  }

  await recordAuditLog(db, {
    action: "product.created",
    entityType: "product",
    entityId: row.slug,
    actorEmail,
    details: { category: row.category, basePriceFcfa: row.basePriceFcfa },
    nowMs,
  })

  return mapAdminProduct(row)
}

export async function setProductPublished(
  db: CatalogDatabase,
  input: { id: string; published: boolean },
  actorEmail: string,
  nowMs: number,
): Promise<AdminProduct | null> {
  const [existing] = await db.select().from(products).where(eq(products.id, input.id))
  if (!existing) return null

  const [updated] = await db
    .update(products)
    .set({ isPublished: input.published, updatedAtMs: nowMs })
    .where(eq(products.id, input.id))
    .returning()

  if (!updated) return null

  await recordAuditLog(db, {
    action: input.published ? "product.published" : "product.unpublished",
    entityType: "product",
    entityId: updated.slug,
    actorEmail,
    details: { published: input.published },
    nowMs,
  })

  return mapAdminProduct(updated)
}

const DEMO_PRODUCTS: readonly CreateProductInput[] = [
  {
    slug: "tee-uni-classique",
    nameFr: "Tee-shirt Uni Classique",
    nameEn: "Classic Plain T-Shirt",
    descriptionFr: "Coupe droite polyvalente, coton respirant pensé pour le quotidien.",
    descriptionEn: "Versatile regular fit, breathable cotton built for everyday wear.",
    category: "classique",
    basePriceFcfa: 8_500,
    isPublished: true,
    isDemo: true,
    materials: [
      { id: "coton_180", labelFr: "Coton 180 g/m²", labelEn: "Cotton 180 gsm", supplementFcfa: 0 },
      {
        id: "coton_240",
        labelFr: "Coton épais 240 g/m²",
        labelEn: "Heavy cotton 240 gsm",
        supplementFcfa: 2_000,
      },
    ],
    styles: [
      { id: "classique", labelFr: "Classique", labelEn: "Classic", supplementFcfa: 0 },
      { id: "oversize", labelFr: "Oversize", labelEn: "Oversize", supplementFcfa: 1_500 },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    allowedCombinations: ["coton_180", "coton_240"].flatMap((materialId) =>
      ["classique", "oversize"].flatMap((styleId) =>
        ["S", "M", "L", "XL", "XXL"].map((size) => ({ materialId, styleId, size })),
      ),
    ),
  },
  {
    slug: "tee-oversize-epais",
    nameFr: "Tee-shirt Oversize Épais",
    nameEn: "Heavyweight Oversize T-Shirt",
    descriptionFr: "Épaules tombantes et grammage généreux pour un tombé structuré.",
    descriptionEn: "Drop-shoulder cut with heavyweight fabric for a structured drape.",
    category: "oversize",
    basePriceFcfa: 12_000,
    isPublished: true,
    isDemo: true,
    materials: [
      {
        id: "coton_240",
        labelFr: "Coton épais 240 g/m²",
        labelEn: "Heavy cotton 240 gsm",
        supplementFcfa: 0,
      },
      {
        id: "coton_280",
        labelFr: "Coton premium 280 g/m²",
        labelEn: "Premium cotton 280 gsm",
        supplementFcfa: 3_000,
      },
    ],
    styles: [{ id: "oversize", labelFr: "Oversize", labelEn: "Oversize", supplementFcfa: 0 }],
    sizes: ["M", "L", "XL", "XXL"],
    allowedCombinations: ["coton_240", "coton_280"].flatMap((materialId) =>
      ["M", "L", "XL", "XXL"].map((size) => ({ materialId, styleId: "oversize", size })),
    ),
  },
]

/** Graines idempotentes du catalogue de démonstration (badge DÉMO). */
export async function seedDemoCatalog(db: CatalogDatabase, nowMs = Date.now()): Promise<number> {
  let inserted = 0
  for (const item of DEMO_PRODUCTS) {
    const [existing] = await db.select().from(products).where(eq(products.slug, item.slug))
    if (existing) continue
    await db.insert(products).values({
      id: randomUUID(),
      slug: item.slug,
      nameFr: item.nameFr,
      nameEn: item.nameEn,
      descriptionFr: item.descriptionFr,
      descriptionEn: item.descriptionEn,
      category: item.category,
      basePriceFcfa: item.basePriceFcfa,
      isPublished: item.isPublished ?? true,
      isDemo: true,
      materialsJson: JSON.stringify(item.materials),
      stylesJson: JSON.stringify(item.styles),
      sizesJson: JSON.stringify(item.sizes),
      allowedCombinationsJson: JSON.stringify(item.allowedCombinations),
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    })
    inserted += 1
  }
  return inserted
}

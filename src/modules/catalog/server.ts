import "server-only"

import { randomUUID } from "node:crypto"
import { asc, desc, eq } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { type ProductRow, products } from "@/db/schema"
import type { Locale } from "@/lib/i18n/config"
import { recordAuditLog } from "@/modules/audit/server"
import {
  type AdminProduct,
  type AllowedCombination,
  type CatalogOption,
  type CatalogSort,
  filterProducts,
  type ProductCategory,
  type ProductPhotos,
  type PublicProductDetail,
  type PublicProductSummary,
} from "./domain"

export type CatalogDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select" | "update"
>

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
    photos: JSON.parse(row.photosJson) as ProductPhotos,
    colorIds: JSON.parse(row.colorIdsJson) as string[],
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
    photos: JSON.parse(row.photosJson) as ProductPhotos,
    colorIds: JSON.parse(row.colorIdsJson) as string[],
  }
}

export async function listPublicProducts(
  db: CatalogDatabase,
  options: {
    locale: Locale
    category?: ProductCategory
    sort?: CatalogSort
    styleId?: string
    materialId?: string
    colorId?: string
    maxPriceFcfa?: number
  },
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
    .orderBy(orderBy, asc(products.slug))

  // Même règle de filtrage que dans le navigateur ; l'ordre vient déjà de la base.
  const { locale, sort: _, ...filters } = options
  return filterProducts(
    rows.map((row) => mapPublicDetail(row, locale)),
    filters,
  ).map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    category: product.category,
    basePriceFcfa: product.basePriceFcfa,
    isDemo: product.isDemo,
  }))
}

/** Cuts and fabrics offered by at least one published product, for the catalogue filters. */
export async function listCatalogFacets(
  db: CatalogDatabase,
  locale: Locale,
): Promise<{
  styles: { id: string; label: string }[]
  materials: { id: string; label: string }[]
}> {
  const rows = await db.select().from(products).where(eq(products.isPublished, true))
  const collect = (pick: (row: ProductRow) => string) => {
    const found = new Map<string, string>()
    for (const row of rows) {
      for (const option of JSON.parse(pick(row)) as CatalogOption[]) {
        found.set(option.id, locale === "en" ? option.labelEn : option.labelFr)
      }
    }
    return [...found].map(([id, label]) => ({ id, label }))
  }
  return {
    styles: collect((row) => row.stylesJson),
    materials: collect((row) => row.materialsJson),
  }
}

/** Every published product with its options, in one query: what the catalogue page shows. */
export async function listPublicProductDetails(
  db: CatalogDatabase,
  locale: Locale,
): Promise<PublicProductDetail[]> {
  const rows = await db
    .select()
    .from(products)
    .where(eq(products.isPublished, true))
    .orderBy(desc(products.createdAtMs), asc(products.slug))
  return rows.map((row) => mapPublicDetail(row, locale))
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
  photos?: ProductPhotos
  colorIds?: string[]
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
      photosJson: JSON.stringify(input.photos ?? {}),
      colorIdsJson: JSON.stringify(input.colorIds ?? []),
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

/** The slug is the public address of the product: it never changes. */
export async function updateProduct(
  db: CatalogDatabase,
  input: CreateProductInput & { id: string },
  actorEmail: string,
  nowMs: number,
): Promise<AdminProduct | null> {
  const [row] = await db
    .update(products)
    .set({
      nameFr: input.nameFr.trim(),
      nameEn: input.nameEn.trim(),
      descriptionFr: input.descriptionFr.trim(),
      descriptionEn: input.descriptionEn.trim(),
      category: input.category,
      basePriceFcfa: input.basePriceFcfa,
      ...(input.isPublished === undefined ? {} : { isPublished: input.isPublished }),
      ...(input.isDemo === undefined ? {} : { isDemo: input.isDemo }),
      materialsJson: JSON.stringify(input.materials),
      stylesJson: JSON.stringify(input.styles),
      sizesJson: JSON.stringify(input.sizes),
      allowedCombinationsJson: JSON.stringify(input.allowedCombinations),
      ...(input.photos === undefined ? {} : { photosJson: JSON.stringify(input.photos) }),
      ...(input.colorIds === undefined ? {} : { colorIdsJson: JSON.stringify(input.colorIds) }),
      updatedAtMs: nowMs,
    })
    .where(eq(products.id, input.id))
    .returning()
  if (!row) return null

  await recordAuditLog(db, {
    action: "product.updated",
    entityType: "product",
    entityId: row.slug,
    actorEmail,
    details: { basePriceFcfa: row.basePriceFcfa },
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

const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"]

function combinations(materials: readonly CatalogOption[], styles: readonly CatalogOption[]) {
  return materials.flatMap((material) =>
    styles.flatMap((style) =>
      ALL_SIZES.map((size) => ({ materialId: material.id, styleId: style.id, size })),
    ),
  )
}

const option = (id: string, labelFr: string, labelEn: string, supplementFcfa = 0) => ({
  id,
  labelFr,
  labelEn,
  supplementFcfa,
})

/** Matière : le grammage est aussi enregistré comme nombre. */
const fabric = (id: string, labelFr: string, labelEn: string, gsm: number, supplementFcfa = 0) => ({
  ...option(id, labelFr, labelEn, supplementFcfa),
  gsm,
})

const PLAIN_MATERIALS = [
  fabric("coton_180", "Coton 180 g/m²", "Cotton 180 gsm", 180),
  fabric("polyester_160", "Polyester 160 g/m²", "Polyester 160 gsm", 160, 500),
  fabric("lin_170", "Lin 170 g/m²", "Linen 170 gsm", 170, 2_500),
  fabric("stretch_200", "Coton stretch 200 g/m²", "Stretch cotton 200 gsm", 200, 1_500),
]
const NECKS = [option("col_rond", "Col rond", "Crew neck"), option("col_v", "Col V", "V-neck", 500)]
const POLO_MATERIALS = [fabric("pique_220", "Maille piquée 220 g/m²", "Piqué knit 220 gsm", 220)]
const POLO_STYLES = [option("polo", "Polo", "Polo")]

const DEMO_PRODUCTS: readonly CreateProductInput[] = [
  {
    slug: "tee-col-v-leger",
    nameFr: "Tee-shirt Léger Col Rond ou V",
    nameEn: "Light Crew or V-Neck T-Shirt",
    descriptionFr: "Uni et léger, en coton, polyester, lin ou coton stretch.",
    descriptionEn: "Plain and light, in cotton, polyester, linen or stretch cotton.",
    category: "classique",
    basePriceFcfa: 9_000,
    isPublished: true,
    isDemo: true,
    materials: PLAIN_MATERIALS,
    styles: NECKS,
    sizes: ALL_SIZES,
    allowedCombinations: combinations(PLAIN_MATERIALS, NECKS),
  },
  {
    slug: "polo-uni",
    nameFr: "Polo Uni",
    nameEn: "Plain Polo Shirt",
    descriptionFr: "Polo en maille piquée, col côtelé et deux boutons.",
    descriptionEn: "Piqué knit polo with a ribbed collar and two buttons.",
    category: "polo",
    basePriceFcfa: 11_000,
    isPublished: true,
    isDemo: true,
    materials: POLO_MATERIALS,
    styles: POLO_STYLES,
    sizes: ALL_SIZES,
    allowedCombinations: combinations(POLO_MATERIALS, POLO_STYLES),
  },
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
      fabric("coton_180", "Coton 180 g/m²", "Cotton 180 gsm", 180),
      fabric("coton_240", "Coton épais 240 g/m²", "Heavy cotton 240 gsm", 240, 2_000),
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
      fabric("coton_240", "Coton épais 240 g/m²", "Heavy cotton 240 gsm", 240),
      fabric("coton_280", "Coton premium 280 g/m²", "Premium cotton 280 gsm", 280, 3_000),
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

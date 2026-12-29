export const PRODUCT_CATEGORIES = ["classique", "oversize", "polo", "autre", "lot"] as const
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number]

export const PRODUCT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] as const
export type ProductSize = (typeof PRODUCT_SIZES)[number]

export const PRODUCT_VIEWS = ["front", "back", "side", "detail"] as const
export type ProductView = (typeof PRODUCT_VIEWS)[number]

/** Vraies photos d'un produit, servies par le site ; la silhouette remplace celles qui manquent. */
export type ProductPhotos = Partial<Record<ProductView, string>>

export type CatalogOption = {
  id: string
  labelFr: string
  labelEn: string
  supplementFcfa: number
  /** Grammage en g/m², pour les matières. */
  gsm?: number
}

/** Grammage d'une matière ; les données antérieures au champ `gsm` le portent dans le libellé. */
export function materialGsm(material: CatalogOption | undefined): number | null {
  if (!material) return null
  return material.gsm ?? (Number(/(\d{2,3})\s*g/.exec(material.labelFr)?.[1]) || null)
}

export type AllowedCombination = {
  materialId: string
  styleId: string
  size: string
}

export type PricingCatalogItem = {
  id: string
  basePriceFcfa: number
  materials: readonly CatalogOption[]
  styles: readonly CatalogOption[]
  sizes: readonly string[]
  allowedCombinations: readonly AllowedCombination[]
}

export type PricingLineInput = {
  materialId: string
  styleId: string
  size: string
  quantity: number
}

export type PricingErrorCode = "INVALID_COMBINATION" | "INVALID_QUANTITY"

export class PricingError extends Error {
  readonly code: PricingErrorCode

  constructor(code: PricingErrorCode, message: string) {
    super(message)
    this.name = "PricingError"
    this.code = code
  }
}

export function isAllowedCombination(
  product: PricingCatalogItem,
  materialId: string,
  styleId: string,
  size: string,
): boolean {
  return product.allowedCombinations.some(
    (combo) => combo.materialId === materialId && combo.styleId === styleId && combo.size === size,
  )
}

/**
 * Module de prix pur partagé entre client et serveur.
 * Toute combinaison absente des données ou quantité invalide lève un `PricingError`.
 */
export function calculateLinePrice(
  product: PricingCatalogItem,
  line: PricingLineInput,
): { unitPriceFcfa: number; lineTotalFcfa: number } {
  if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
    throw new PricingError("INVALID_QUANTITY", "La quantité doit être un entier positif.")
  }

  const material = product.materials.find((m) => m.id === line.materialId)
  const style = product.styles.find((s) => s.id === line.styleId)
  if (
    !material ||
    !style ||
    !product.sizes.includes(line.size) ||
    !isAllowedCombination(product, line.materialId, line.styleId, line.size)
  ) {
    throw new PricingError(
      "INVALID_COMBINATION",
      "Cette combinaison matière, style et taille n'est pas disponible.",
    )
  }

  const unitPriceFcfa = product.basePriceFcfa + material.supplementFcfa + style.supplementFcfa
  return {
    unitPriceFcfa,
    lineTotalFcfa: unitPriceFcfa * line.quantity,
  }
}

export function calculateOrderTotal(
  product: PricingCatalogItem,
  lines: readonly PricingLineInput[],
): { totalQuantity: number; totalFcfa: number } {
  let totalQuantity = 0
  let totalFcfa = 0
  for (const line of lines) {
    const priced = calculateLinePrice(product, line)
    totalQuantity += line.quantity
    totalFcfa += priced.lineTotalFcfa
  }
  return { totalQuantity, totalFcfa }
}

export function formatFcfa(amount: number): string {
  return `${Math.round(amount).toLocaleString("fr-FR")} FCFA`
}

export type PublicProductSummary = {
  id: string
  slug: string
  name: string
  description: string
  category: ProductCategory
  basePriceFcfa: number
  isDemo: boolean
}

export type PublicProductDetail = PublicProductSummary & {
  materials: CatalogOption[]
  styles: CatalogOption[]
  sizes: string[]
  allowedCombinations: AllowedCombination[]
  photos?: ProductPhotos
}

export type AdminProduct = {
  id: string
  slug: string
  nameFr: string
  nameEn: string
  descriptionFr: string
  descriptionEn: string
  category: ProductCategory
  basePriceFcfa: number
  isPublished: boolean
  isDemo: boolean
  materials: CatalogOption[]
  styles: CatalogOption[]
  sizes: string[]
  allowedCombinations: AllowedCombination[]
  photos?: ProductPhotos
  createdAt: string
  updatedAt: string
}

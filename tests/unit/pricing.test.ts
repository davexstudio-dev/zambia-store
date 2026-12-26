import { describe, expect, it } from "vitest"

import {
  calculateLinePrice,
  calculateOrderTotal,
  type PricingCatalogItem,
  PricingError,
} from "@/modules/catalog/domain"

const sampleProduct: PricingCatalogItem = {
  id: "p1",
  basePriceFcfa: 10_000,
  materials: [
    { id: "coton_180", labelFr: "Coton 180 g/m²", labelEn: "Cotton 180 gsm", supplementFcfa: 0 },
    {
      id: "coton_240",
      labelFr: "Coton épais 240 g/m²",
      labelEn: "Heavy cotton 240 gsm",
      supplementFcfa: 2_500,
    },
  ],
  styles: [
    { id: "classique", labelFr: "Classique", labelEn: "Classic", supplementFcfa: 0 },
    { id: "oversize", labelFr: "Oversize", labelEn: "Oversize", supplementFcfa: 1_500 },
  ],
  sizes: ["S", "M", "L", "XL"],
  allowedCombinations: [
    { materialId: "coton_180", styleId: "classique", size: "M" },
    { materialId: "coton_180", styleId: "classique", size: "L" },
    { materialId: "coton_240", styleId: "oversize", size: "L" },
    { materialId: "coton_240", styleId: "oversize", size: "XL" },
  ],
}

describe("module de prix pur (domain.ts)", () => {
  it("calcule base + supplément matière + supplément style × quantité", () => {
    const unit = calculateLinePrice(sampleProduct, {
      materialId: "coton_180",
      styleId: "classique",
      size: "M",
      quantity: 2,
    })
    expect(unit).toEqual({ unitPriceFcfa: 10_000, lineTotalFcfa: 20_000 })

    const heavy = calculateLinePrice(sampleProduct, {
      materialId: "coton_240",
      styleId: "oversize",
      size: "L",
      quantity: 3,
    })
    expect(heavy).toEqual({ unitPriceFcfa: 14_000, lineTotalFcfa: 42_000 })
  })

  it("additionne plusieurs lignes en commande groupée", () => {
    const total = calculateOrderTotal(sampleProduct, [
      { materialId: "coton_180", styleId: "classique", size: "M", quantity: 2 },
      { materialId: "coton_240", styleId: "oversize", size: "XL", quantity: 1 },
    ])
    expect(total).toEqual({
      totalQuantity: 3,
      totalFcfa: 34_000,
    })
  })

  it("lève une erreur typée PricingError pour une combinaison inexistante ou quantité invalide", () => {
    expect(() =>
      calculateLinePrice(sampleProduct, {
        materialId: "coton_180",
        styleId: "oversize",
        size: "S",
        quantity: 1,
      }),
    ).toThrow(PricingError)

    try {
      calculateLinePrice(sampleProduct, {
        materialId: "coton_180",
        styleId: "oversize",
        size: "S",
        quantity: 1,
      })
    } catch (error) {
      expect(error).toBeInstanceOf(PricingError)
      expect((error as PricingError).code).toBe("INVALID_COMBINATION")
    }

    expect(() =>
      calculateLinePrice(sampleProduct, {
        materialId: "coton_180",
        styleId: "classique",
        size: "M",
        quantity: 0,
      }),
    ).toThrow(PricingError)
  })
})

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { ProductGallery2D } from "@/components/molecules/product-gallery-2d"
import { ProductConfigurator } from "@/components/organisms/product-configurator"
import type { PublicProductDetail } from "@/modules/catalog/domain"

afterEach(() => {
  cleanup()
})

const demoProduct: PublicProductDetail = {
  id: "p-demo",
  slug: "tee-classique",
  name: "Tee-shirt Classique",
  description: "Coton respirant coupe droite.",
  category: "classique",
  basePriceFcfa: 10_000,
  isDemo: true,
  materials: [
    { id: "coton_180", labelFr: "Coton 180 g/m²", labelEn: "Cotton 180 gsm", supplementFcfa: 0 },
    {
      id: "coton_240",
      labelFr: "Coton 240 g/m²",
      labelEn: "Cotton 240 gsm",
      supplementFcfa: 2_500,
    },
  ],
  styles: [
    { id: "classique", labelFr: "Classique", labelEn: "Classic", supplementFcfa: 0 },
    { id: "oversize", labelFr: "Oversize", labelEn: "Oversize", supplementFcfa: 1_500 },
  ],
  sizes: ["S", "M", "L"],
  allowedCombinations: [
    { materialId: "coton_180", styleId: "classique", size: "M" },
    { materialId: "coton_180", styleId: "classique", size: "L" },
    { materialId: "coton_240", styleId: "oversize", size: "L" },
  ],
}

const demoColors = [
  { id: "c1", hex: "#090909", label: "Noir profond" },
  { id: "c2", hex: "#B3261E", label: "Rouge turc" },
]

describe("PriceFcfa et ProductGallery2D", () => {
  it("formate un montant FCFA avec tabular-nums", () => {
    render(<PriceFcfa amount={12500} />)
    const el = screen.getByText(/12.*500.*FCFA/)
    expect(el.className).toContain("tabular-nums")
  })

  it("permet de changer l'angle de la galerie 2D", () => {
    render(<ProductGallery2D hex="#090909" label="Noir profond" styleId="classique" />)
    fireEvent.click(screen.getByRole("button", { name: "Dos" }))
    expect(screen.getByRole("img", { name: /Dos/i })).toBeTruthy()
  })
})

describe("ProductConfigurator (standard et commande groupée)", () => {
  it("met à jour le prix total en mode standard et signale une combinaison invalide", () => {
    const onAdd = vi.fn()
    render(
      <ProductConfigurator
        colors={demoColors}
        locale="fr"
        onAddLines={onAdd}
        product={demoProduct}
      />,
    )

    // Sélectionner S (combinaison invalide avec coton_180 + classique)
    fireEvent.click(screen.getByRole("button", { name: "S" }))
    expect(screen.getByRole("alert").textContent).toMatch(/n'est pas disponible/i)

    // Sélectionner M (combinaison valide : 10 000 FCFA)
    fireEvent.click(screen.getByRole("button", { name: "M" }))
    expect(screen.getAllByText(/10.*000.*FCFA/).length).toBeGreaterThanOrEqual(1)

    fireEvent.click(screen.getByRole("button", { name: /Ajouter au panier/i }))
    expect(onAdd).toHaveBeenCalledTimes(1)
  })
})

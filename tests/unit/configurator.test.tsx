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

describe("Galerie 2D : angle latéral et photos", () => {
  it("propose face, dos, côté et détail", () => {
    render(<ProductGallery2D hex="#090909" label="Noir profond" styleId="oversize" />)
    for (const name of ["Face", "Dos", "Côté", "Détail"]) {
      fireEvent.click(screen.getByRole("button", { name }))
      expect(screen.getByRole("img", { name: new RegExp(name) })).toBeTruthy()
    }
  })

  it("montre la photo du produit quand elle existe, sinon la silhouette", () => {
    const { container } = render(
      <ProductGallery2D
        hex="#090909"
        label="Noir profond"
        photos={{ side: "/produits/tee-cote.webp" }}
        styleId="classique"
      />,
    )
    expect(container.querySelector("img")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Côté" }))
    expect(container.querySelector("img")?.getAttribute("src")).toContain("tee-cote.webp")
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

describe("Commande groupée ligne par ligne", () => {
  function openBulk(onAdd = vi.fn()) {
    render(
      <ProductConfigurator
        colors={demoColors}
        locale="fr"
        onAddLines={onAdd}
        product={demoProduct}
      />,
    )
    // La taille présélectionnée est M, valide en coton 180 et coupe classique.
    fireEvent.click(screen.getByRole("button", { name: "Commande groupée" }))
    return onAdd
  }
  const choose = (name: string, value: string) =>
    fireEvent.change(screen.getByLabelText(name), { target: { value } })

  it("chiffre chaque ligne avec sa propre matière et sa propre coupe", () => {
    const onAdd = openBulk()
    fireEvent.click(screen.getByRole("button", { name: "Ajouter une ligne" }))
    choose("Matière ligne 2", "coton_240")
    choose("Coupe ligne 2", "oversize")
    choose("Taille ligne 2", "L")
    choose("Couleur ligne 2", "c2")

    fireEvent.click(screen.getByRole("button", { name: "Ajouter le lot au panier" }))

    expect(onAdd).toHaveBeenCalledWith([
      expect.objectContaining({
        colorId: "c1",
        materialId: "coton_180",
        styleId: "classique",
        size: "M",
        unitPriceFcfa: 10_000,
      }),
      expect.objectContaining({
        colorId: "c2",
        materialId: "coton_240",
        styleId: "oversize",
        size: "L",
        unitPriceFcfa: 14_000,
      }),
    ])
  })

  it("supprime une ligne et explique que le lot est vide", () => {
    openBulk()
    fireEvent.click(screen.getByRole("button", { name: "Ajouter une ligne" }))
    fireEvent.click(screen.getByRole("button", { name: "Supprimer la ligne 1" }))
    fireEvent.click(screen.getByRole("button", { name: "Ajouter une ligne" }))
    // Deux lignes distinctes après suppression puis ajout.
    expect(screen.getAllByLabelText(/^Quantité ligne/)).toHaveLength(2)
    choose("Quantité ligne 2", "3")
    expect((screen.getByLabelText("Quantité ligne 1") as HTMLInputElement).value).toBe("1")

    fireEvent.click(screen.getByRole("button", { name: "Supprimer la ligne 2" }))
    fireEvent.click(screen.getByRole("button", { name: "Supprimer la ligne 1" }))
    expect(screen.getByRole("status").textContent).toMatch(/lot est vide/i)
    expect(
      screen.getByRole("button", { name: "Ajouter le lot au panier" }).hasAttribute("disabled"),
    ).toBe(true)
  })
})

// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest"

import { OccasionCard } from "@/components/molecules/occasion-card"
import { ProductGallery2D } from "@/components/molecules/product-gallery-2d"

import { cleanup, fireEvent, render, screen } from "./render"

vi.mock("@/lib/rpc-client", () => ({ rpc: { survey: { submit: vi.fn() } } }))
vi.mock("next/image", () => ({
  default: ({ fill: _, ...props }: React.ComponentProps<"img"> & { fill?: boolean }) => (
    // biome-ignore lint/performance/noImgElement: stand-in for next/image in jsdom
    <img alt="" {...props} />
  ),
}))

afterEach(cleanup)

describe("galerie produit", () => {
  it("revient au dessin quand la photo ne se charge pas", () => {
    const { container } = render(
      <ProductGallery2D
        hex="#090909"
        label="Noir"
        photos={{ front: "/produits/absente.webp" }}
        styleId="classique"
      />,
    )
    const photo = container.querySelector("img")
    expect(photo).not.toBeNull()
    fireEvent.error(photo as HTMLImageElement)
    expect(container.querySelector("img")).toBeNull()
    expect(screen.getByText(/Modèle simplifié/)).toBeTruthy()
  })
})

describe("étude de consommation", () => {
  it("n'envoie rien quand la seule réponse est effacée", () => {
    render(<OccasionCard locale="fr" orderNumber="ZB-2026-0001" />)
    const send = screen.getByRole("button", { name: "Envoyer mes réponses" })
    const cut = screen.getByLabelText("Coupe préférée")
    fireEvent.change(cut, { target: { value: "polo" } })
    expect(send).toHaveProperty("disabled", false)
    fireEvent.change(cut, { target: { value: "" } })
    expect(send).toHaveProperty("disabled", true)
  })
})

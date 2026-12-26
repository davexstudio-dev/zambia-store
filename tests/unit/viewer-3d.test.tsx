// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ProductViewerToggle } from "@/components/molecules/product-viewer-toggle"
import { detectThreeDCapability, fabricWeightForMaterial } from "@/lib/viewer-3d"

vi.mock("next/dynamic", () => ({
  default: () => {
    return function MockThreeDCanvas({
      hex,
      styleId,
      materialWeight,
      reducedMotion,
    }: {
      hex: string
      styleId: string
      materialWeight: string
      reducedMotion: boolean
    }) {
      return (
        <div
          data-hex={hex}
          data-reduced-motion={String(reducedMotion)}
          data-style={styleId}
          data-testid="three-d-canvas"
        >
          <span>Modèle 3D simplifié ({materialWeight})</span>
        </div>
      )
    }
  },
}))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe("détection de capacité 3D et grammage", () => {
  it("désactive la 3D quand saveData est actif", () => {
    const result = detectThreeDCapability({
      hasWebGL: true,
      saveData: true,
      reducedMotion: false,
    })
    expect(result).toEqual({ supported: false, reason: "save_data", reducedMotion: false })
  })

  it("désactive la 3D quand WebGL est absent", () => {
    const result = detectThreeDCapability({
      hasWebGL: false,
      saveData: false,
      reducedMotion: false,
    })
    expect(result).toEqual({ supported: false, reason: "no_webgl", reducedMotion: false })
  })

  it("autorise la 3D et propage prefers-reduced-motion", () => {
    expect(
      detectThreeDCapability({ hasWebGL: true, saveData: false, reducedMotion: true }),
    ).toEqual({ supported: true, reason: null, reducedMotion: true })
  })

  it("déduit le grammage depuis l'identifiant matière", () => {
    expect(fabricWeightForMaterial("coton_180")).toBe("180 g/m²")
    expect(fabricWeightForMaterial("coton_240")).toBe("240 g/m²")
    expect(fabricWeightForMaterial("coton_280")).toBe("280 g/m²")
    expect(fabricWeightForMaterial("inconnue")).toBe("180 g/m²")
  })
})

describe("ProductViewerToggle (repli 2D et activation 3D)", () => {
  it("affiche la vue 2D par défaut et le message de repli si WebGL est absent", () => {
    render(
      <ProductViewerToggle
        capability={{ supported: false, reason: "no_webgl", reducedMotion: false }}
        hex="#090909"
        label="Noir profond"
        materialId="coton_240"
        styleId="oversize"
      />,
    )

    expect(screen.getByRole("img", { name: /Aperçu 2D/i })).toBeTruthy()
    expect(screen.getByText(/240 g\/m²/)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /Activer la vue 3D/i }))
    expect(screen.getByRole("status").textContent).toMatch(/WebGL/i)
    expect(screen.queryByTestId("three-d-canvas")).toBeNull()
  })

  it("affiche un message de repli si l'économie de données (saveData) est active", () => {
    render(
      <ProductViewerToggle
        capability={{ supported: false, reason: "save_data", reducedMotion: false }}
        hex="#090909"
        label="Noir profond"
        materialId="coton_180"
        styleId="classique"
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: /Activer la vue 3D/i }))
    expect(screen.getByRole("status").textContent).toMatch(/économie de données/i)
    expect(screen.queryByTestId("three-d-canvas")).toBeNull()
  })

  it("charge la vue 3D uniquement au clic et affiche la mention de modèle simplifié", async () => {
    render(
      <ProductViewerToggle
        capability={{ supported: true, reason: null, reducedMotion: true }}
        hex="#B3261E"
        label="Rouge turc"
        materialId="coton_280"
        styleId="oversize"
      />,
    )

    // Avant le clic : aucun canvas 3D chargé.
    expect(screen.queryByTestId("three-d-canvas")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Activer la vue 3D/i }))
    await waitFor(() => {
      const canvas = screen.getByTestId("three-d-canvas")
      expect(canvas.getAttribute("data-hex")).toBe("#B3261E")
      expect(canvas.getAttribute("data-style")).toBe("oversize")
      expect(canvas.getAttribute("data-reduced-motion")).toBe("true")
    })
    expect(screen.getByText(/modèle simplifié et non un scan du produit réel/i)).toBeTruthy()
  })
})

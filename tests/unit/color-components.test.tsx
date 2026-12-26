// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ColorSwatch } from "@/components/atoms/color-swatch"
import { ColorPicker } from "@/components/molecules/color-picker"

afterEach(() => {
  cleanup()
})

describe("ColorSwatch (atome)", () => {
  it("rend la pastille avec son libellé accessible et sa teinte", () => {
    render(<ColorSwatch hex="#B3261E" label="Rouge turc" selected />)
    const swatch = screen.getByRole("img", { name: "Rouge turc" })
    expect(swatch).toBeTruthy()
    expect(swatch.style.backgroundColor).toBe("rgb(179, 38, 30)")
  })
})

describe("ColorPicker (molécule)", () => {
  it("affiche les appellations validées et remonte la sélection", () => {
    const onChange = vi.fn()
    render(
      <ColorPicker
        colors={[
          { id: "c1", hex: "#B3261E", label: "Rouge turc" },
          { id: "c2", hex: "#090909", label: "Noir profond" },
        ]}
        onChange={onChange}
        value="c1"
      />,
    )

    const redBtn = screen.getByRole("button", { name: /Rouge turc/ })
    const blackBtn = screen.getByRole("button", { name: /Noir profond/ })
    expect(redBtn.getAttribute("aria-pressed")).toBe("true")
    expect(blackBtn.getAttribute("aria-pressed")).toBe("false")

    fireEvent.click(blackBtn)
    expect(onChange).toHaveBeenCalledWith("c2")
  })
})

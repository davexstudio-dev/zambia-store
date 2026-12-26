import { describe, expect, it } from "vitest"

import { isValidHexColor, nextLabelStatusOnEdit, normalizeHexColor } from "@/modules/colors/domain"

describe("domaine couleurs", () => {
  it("valide et normalise les teintes techniques hexadécimales", () => {
    expect(isValidHexColor("#dafb56")).toBe(true)
    expect(isValidHexColor("#090909")).toBe(true)
    expect(isValidHexColor("#fff")).toBe(false)
    expect(isValidHexColor("dafb56")).toBe(false)
    expect(normalizeHexColor("  #DaFb56 ")).toBe("#DAFB56")
  })

  it("renvoie toute appellation modifiée en validation (proposee)", () => {
    expect(nextLabelStatusOnEdit("validee")).toBe("proposee")
    expect(nextLabelStatusOnEdit("retiree")).toBe("proposee")
    expect(nextLabelStatusOnEdit("proposee")).toBe("proposee")
  })
})

import { describe, expect, it } from "vitest"

import { canTransitionSavStatus, formatSavNumber } from "@/modules/sav/domain"
import {
  generateSavTrackingCode,
  hashSavTrackingCode,
  verifySavTrackingCode,
} from "@/modules/sav/tracking-code"

describe("domaine SAV", () => {
  it("formate un numéro de demande SAV lisible", () => {
    expect(formatSavNumber(2026, 1)).toBe("SAV-2026-0001")
    expect(formatSavNumber(2026, 42)).toBe("SAV-2026-0042")
  })

  it("génère, hache et vérifie un code de suivi SAV en temps constant", () => {
    const code = generateSavTrackingCode()
    expect(code.length).toBeGreaterThanOrEqual(12)

    const hash = hashSavTrackingCode(code)
    expect(hash).not.toContain(code)
    expect(verifySavTrackingCode(code, hash)).toBe(true)
    expect(verifySavTrackingCode("MAUVAIS-CODE", hash)).toBe(false)
    expect(verifySavTrackingCode(code, "hash-invalide")).toBe(false)
  })

  it("applique la machine d'états SAV (ouverte, en_cours, resolue)", () => {
    expect(canTransitionSavStatus("ouverte", "en_cours")).toBe(true)
    expect(canTransitionSavStatus("ouverte", "resolue")).toBe(true)
    expect(canTransitionSavStatus("en_cours", "resolue")).toBe(true)
    expect(canTransitionSavStatus("en_cours", "ouverte")).toBe(false)
    expect(canTransitionSavStatus("resolue", "ouverte")).toBe(false)
    expect(canTransitionSavStatus("resolue", "en_cours")).toBe(false)
  })
})

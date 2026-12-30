import { describe, expect, it, vi } from "vitest"

import { isValidPaymentValue, maskPaymentValue } from "@/modules/payments/domain"
import { open, seal } from "@/server/crypto/secret-box"

vi.mock("server-only", () => ({}))

const KEY = "a".repeat(64)

describe("coffre des réglages", () => {
  it("ne se rouvre qu'avec la même clé, le même réglage et le texte intact", () => {
    const sealed = seal("+225 07 11 22 33 44", KEY, "payment:wave")
    expect(sealed).not.toContain("07 11")
    expect(open(sealed, KEY, "payment:wave")).toBe("+225 07 11 22 33 44")
    expect(open(sealed, "b".repeat(64), "payment:wave")).toBeNull()
    expect(open(sealed, KEY, "payment:virement")).toBeNull()
    for (const broken of ["", "v1", "v1.a.b", "v2.a.b.c", `${sealed}.suffixe`]) {
      expect(open(broken, KEY, "payment:wave")).toBeNull()
    }
  })
})

describe("coordonnées de paiement", () => {
  it("accepte 8 à 15 chiffres pour un numéro et un IBAN bien formé", () => {
    for (const ok of ["07112233", "+225 07-11.22 33 44", "123456789012345"]) {
      expect(isValidPaymentValue("wave", ok)).toBe(true)
    }
    for (const bad of ["0711223", "1234567890123456", "07a1223344", "++22507112233"]) {
      expect(isValidPaymentValue("wave", bad)).toBe(false)
    }
    expect(isValidPaymentValue("virement", "CI93 CI00 8011 1301 1342 9120 0589")).toBe(true)
    expect(isValidPaymentValue("virement", "93CI CI00 8011 1301")).toBe(false)
    expect(maskPaymentValue("+225 07 11 22 33 44")).toBe("•••• 3344")
  })
})

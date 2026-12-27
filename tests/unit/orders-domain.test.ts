import { describe, expect, it } from "vitest"

import { formatOrderNumber, PAYMENT_INSTRUCTIONS_DEMO } from "@/modules/orders/domain"
import {
  generateOrderTrackingCode,
  hashOrderTrackingCode,
  verifyOrderTrackingCode,
} from "@/modules/orders/tracking-code"

describe("domaine commandes", () => {
  it("formate un numéro de commande lisible ZB-ANNÉE-NNNN", () => {
    expect(formatOrderNumber(2026, 1)).toBe("ZB-2026-0001")
    expect(formatOrderNumber(2026, 42)).toBe("ZB-2026-0042")
  })

  it("génère, hache et vérifie le code de suivi en temps constant", () => {
    const code = generateOrderTrackingCode()
    expect(code.length).toBeGreaterThanOrEqual(12)

    const hash = hashOrderTrackingCode(code)
    expect(hash).not.toContain(code)
    expect(verifyOrderTrackingCode(code, hash)).toBe(true)
    expect(verifyOrderTrackingCode("MAUVAIS-CODE", hash)).toBe(false)
    expect(verifyOrderTrackingCode(code, "invalide")).toBe(false)
  })

  it("expose les moyens Wave, Orange Money, MTN MoMo et virement marqués DÉMO", () => {
    expect(PAYMENT_INSTRUCTIONS_DEMO.map((m) => m.id)).toEqual([
      "wave",
      "orange_money",
      "mtn_momo",
      "virement",
    ])
    for (const method of PAYMENT_INSTRUCTIONS_DEMO) {
      expect(method.isDemo).toBe(true)
      expect(method.value.length).toBeGreaterThan(5)
    }
  })
})

import { describe, expect, it } from "vitest"

import {
  canTransitionOrderStatus,
  MAX_PROOF_BYTES,
  sniffProofMimeType,
} from "@/modules/orders/domain"

describe("validation des preuves de paiement (magic bytes)", () => {
  it("accepte PDF, PNG, JPEG et WEBP", () => {
    expect(sniffProofMimeType(Buffer.from("%PDF-1.7"))).toBe("application/pdf")
    expect(sniffProofMimeType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(
      "image/png",
    )
    expect(sniffProofMimeType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg")

    const webp = Buffer.alloc(12)
    webp.write("RIFF", 0, "ascii")
    webp.write("WEBP", 8, "ascii")
    expect(sniffProofMimeType(webp)).toBe("image/webp")
    expect(MAX_PROOF_BYTES).toBe(5 * 1024 * 1024)
  })

  it("refuse SVG et tout autre format non autorisé", () => {
    expect(
      sniffProofMimeType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')),
    ).toBeNull()
    expect(sniffProofMimeType(Buffer.from("<?xml version='1.0'?><svg></svg>"))).toBeNull()
    expect(sniffProofMimeType(Buffer.from("hello world"))).toBeNull()
    expect(sniffProofMimeType(Buffer.alloc(0))).toBeNull()
  })
})

describe("machine d'états des commandes", () => {
  it("autorise uniquement les transitions métier valides", () => {
    expect(canTransitionOrderStatus("recue", "validee")).toBe(true)
    expect(canTransitionOrderStatus("recue", "annulee")).toBe(true)
    expect(canTransitionOrderStatus("validee", "en_suivi")).toBe(true)
    expect(canTransitionOrderStatus("validee", "annulee")).toBe(true)

    expect(canTransitionOrderStatus("recue", "en_suivi")).toBe(false)
    expect(canTransitionOrderStatus("en_suivi", "recue")).toBe(false)
    expect(canTransitionOrderStatus("en_suivi", "annulee")).toBe(false)
    expect(canTransitionOrderStatus("annulee", "validee")).toBe(false)
  })
})

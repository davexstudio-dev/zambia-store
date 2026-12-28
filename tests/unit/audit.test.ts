import { describe, expect, it } from "vitest"

import { sanitizeAuditDetails } from "@/modules/audit/domain"

describe("journal d'audit (nettoyage des données sensibles)", () => {
  it("supprime les mots de passe, secrets, codes et données personnelles", () => {
    const sanitized = sanitizeAuditDetails({
      status: "validated",
      orderNumber: "ZB-2026-0001",
      password: "super-secret-password",
      trackingCode: "ABCD-1234",
      email: "client@example.com",
      phone: "+2250700000000",
      token: "jwt-token",
      reason: "Preuve lisible",
    })

    expect(sanitized).toEqual({
      status: "validated",
      orderNumber: "ZB-2026-0001",
      reason: "Preuve lisible",
    })
  })
})

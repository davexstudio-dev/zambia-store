import { describe, expect, it } from "vitest"

import { computeBackoffMs, jobPayloadSchema, sanitizeJobError } from "@/modules/jobs/domain"
import { DEFAULT_SETTINGS, validateSettingValue } from "@/modules/settings/domain"

describe("domaine file de tâches", () => {
  it("valide les charges utiles (identifiants seulement)", () => {
    expect(jobPayloadSchema("expire_order").safeParse({ orderId: "ord-1" }).success).toBe(true)
    expect(jobPayloadSchema("expire_order").safeParse({ orderId: "" }).success).toBe(false)
    expect(jobPayloadSchema("social_post_simulated").safeParse({ postId: "post-1" }).success).toBe(
      true,
    )
  })

  it("calcule une attente exponentielle bornée", () => {
    expect(computeBackoffMs(1)).toBe(60_000)
    expect(computeBackoffMs(2)).toBe(120_000)
    expect(computeBackoffMs(3)).toBe(240_000)
  })

  it("nettoie les messages d'erreur avant stockage", () => {
    expect(sanitizeJobError("Bearer secret-token-12345 failure")).not.toContain(
      "secret-token-12345",
    )
  })
})

describe("domaine paramètres métier", () => {
  it("valide les bornes du registre fermé et refuse les valeurs hors bornes", () => {
    expect(DEFAULT_SETTINGS.order_cancel_days).toBe(7)
    expect(DEFAULT_SETTINGS.order_anonymize_days).toBe(90)

    expect(validateSettingValue("order_cancel_days", 1).ok).toBe(true)
    expect(validateSettingValue("order_cancel_days", 90).ok).toBe(true)
    expect(validateSettingValue("order_cancel_days", 0).ok).toBe(false)
    expect(validateSettingValue("order_cancel_days", 91).ok).toBe(false)

    expect(validateSettingValue("order_anonymize_days", 30).ok).toBe(true)
    expect(validateSettingValue("order_anonymize_days", 365).ok).toBe(true)
    expect(validateSettingValue("order_anonymize_days", 29).ok).toBe(false)
    expect(validateSettingValue("order_anonymize_days", 366).ok).toBe(false)
  })
})

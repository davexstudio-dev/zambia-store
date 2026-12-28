import { describe, expect, it } from "vitest"

import { isDesignSystemEnabled } from "@/lib/design-system-access"

describe("isDesignSystemEnabled (/design-system gate)", () => {
  it("est actif en développement local", () => {
    expect(isDesignSystemEnabled({ NODE_ENV: "development" })).toBe(true)
  })

  it("est actif en preview Vercel même si NODE_ENV vaut production", () => {
    expect(isDesignSystemEnabled({ NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe(true)
  })

  it("est toujours bloqué en production Vercel, même avec ENABLE_DESIGN_SYSTEM=true", () => {
    expect(
      isDesignSystemEnabled({
        NODE_ENV: "production",
        VERCEL_ENV: "production",
        ENABLE_DESIGN_SYSTEM: "true",
      }),
    ).toBe(false)
  })

  it("est bloqué par défaut lorsque NODE_ENV=production hors preview", () => {
    expect(isDesignSystemEnabled({ NODE_ENV: "production" })).toBe(false)
  })

  it("autorise un flag explicite hors VERCEL_ENV=production", () => {
    expect(isDesignSystemEnabled({ NODE_ENV: "production", ENABLE_DESIGN_SYSTEM: "true" })).toBe(
      true,
    )
  })
})

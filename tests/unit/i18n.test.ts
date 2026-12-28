import { describe, expect, it } from "vitest"

import { DEFAULT_LOCALE, isLocale, negotiateLocale } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"

describe("i18n", () => {
  it("valide les langues fr et en uniquement", () => {
    expect(isLocale("fr")).toBe(true)
    expect(isLocale("en")).toBe(true)
    expect(isLocale("es")).toBe(false)
    expect(isLocale(undefined)).toBe(false)
    expect(DEFAULT_LOCALE).toBe("fr")
  })

  it("négocie la langue depuis Accept-Language avec repli sur fr", () => {
    expect(negotiateLocale("en-US,en;q=0.9,fr;q=0.8")).toBe("en")
    expect(negotiateLocale("fr-CI,fr;q=0.9,en;q=0.7")).toBe("fr")
    expect(negotiateLocale("de-DE,es;q=0.8")).toBe("fr")
    expect(negotiateLocale(null)).toBe("fr")
  })

  it("fournit des dictionnaires fr et en complets avec les mêmes clés", () => {
    const fr = getDictionary("fr")
    const en = getDictionary("en")
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort())
    expect(fr.nav.trackOrder).toBeTruthy()
    expect(en.nav.trackOrder).toBeTruthy()
  })
})

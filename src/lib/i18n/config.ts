export const LOCALES = ["fr", "en"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "fr"

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "fr" || value === "en"
}

/**
 * Négocie la langue préférée depuis l'en-tête HTTP `Accept-Language`.
 * Ne retient que `fr` ou `en`, avec repli sur `fr`.
 */
export function negotiateLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE

  const candidates = acceptLanguage
    .split(",")
    .map((part) => {
      const [rawTag = "", ...params] = part.trim().split(";")
      const tag = rawTag.toLowerCase().split("-")[0] ?? ""
      const qParam = params.find((p) => p.trim().startsWith("q="))
      const parsedQ = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1
      const q = Number.isFinite(parsedQ) ? parsedQ : 0
      return { tag, q }
    })
    .filter((entry) => entry.q > 0 && isLocale(entry.tag))
    .sort((a, b) => b.q - a.q)

  return (candidates[0]?.tag as Locale | undefined) ?? DEFAULT_LOCALE
}

/**
 * Prototype ui-five-variants : cinq variantes des pages Suivi, SAV et Studio, commutables via
 * `?variant=A` à `E` sur /fr/suivi, /fr/sav et /fr/studio (jamais en production).
 */
export const VARIANT_KEYS = ["A", "B", "C", "D", "E"] as const
export type VariantKey = (typeof VARIANT_KEYS)[number]
export type VariantPage = "suivi" | "sav" | "studio"

export const VARIANT_PAGES: Record<
  VariantPage,
  { label: string; recommended: VariantKey; variants: Record<VariantKey, string> }
> = {
  suivi: {
    label: "Suivi de commande",
    recommended: "E",
    variants: {
      A: "Tableau dense",
      B: "Maître-détail",
      C: "Pas à pas",
      D: "Recherche d'abord",
      E: "Chronologie",
    },
  },
  sav: {
    label: "SAV",
    recommended: "D",
    variants: {
      A: "Registre",
      B: "Maître-détail",
      C: "Pas à pas",
      D: "Message d'abord",
      E: "Conversation",
    },
  },
  studio: {
    label: "Studio",
    recommended: "B",
    variants: {
      A: "Planche comparative",
      B: "Établi",
      C: "Un motif à la fois",
      D: "Mot-clé géant",
      E: "Toile plein cadre",
    },
  },
}

/** Clé de variante lue dans l'URL, ou `null` pour garder la page actuelle. */
export function parseVariant(value: string | string[] | undefined): VariantKey | null {
  const key = (Array.isArray(value) ? value[0] : value)?.toUpperCase()
  return VARIANT_KEYS.find((candidate) => candidate === key) ?? null
}

export type ProceduralDesign = {
  id: string
  title: string
  pattern: "grid" | "stripes" | "rings"
  seedText: string
  angle: number
  /** Épaisseur et écart du trait ; absents des favoris enregistrés avant eux. */
  stroke?: number
  gap?: number
}

function hashSeed(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

/**
 * Génère des motifs POD procéduraux déterministes (fonction simulée, locale).
 */
export function generateProceduralDesigns(seedText: string): ProceduralDesign[] {
  const normalized = seedText.trim() || "zambia"
  const h = hashSeed(normalized)
  const patterns: readonly ProceduralDesign["pattern"][] = ["grid", "stripes", "rings"]

  return patterns.map((pattern, index) => ({
    id: `${pattern}-${h % 10000}-${index}`,
    title: `${normalized} — Variante ${index + 1}`,
    pattern,
    seedText: normalized,
    angle: ((h + index * 37) % 180) - 90,
    stroke: 3 + ((h >>> 8) % 6),
    gap: 14 + ((h >>> 16) % 4) * 4,
  }))
}

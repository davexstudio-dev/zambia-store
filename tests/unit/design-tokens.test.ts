import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const TARGET_DIRS = [
  "src/app",
  "src/components/molecules",
  "src/components/organisms",
  "src/components/templates",
]

const HEX_COLOR_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g
const ARBITRARY_TW_COLOR_RE =
  /\b(?:bg|text|border|fill|stroke|ring|outline|from|via|to)-\[(?:#|rgb|hsl|oklch|var\(--)[^\]]+\]/g

function walkSourceFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      if (full.replaceAll("\\", "/").includes("src/app/api/og")) continue
      results.push(...walkSourceFiles(full))
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry)) {
      results.push(full)
    }
  }
  return results
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")
}

describe("jetons de couleur (aucune couleur en dur)", () => {
  const files = TARGET_DIRS.flatMap((dir) => walkSourceFiles(dir))

  it("analyse au moins les pages, molécules, organismes et gabarits", () => {
    expect(files.length).toBeGreaterThan(0)
    expect(files.some((f) => f.includes("design-system"))).toBe(true)
  })

  it("interdit les couleurs hexadécimales et valeurs arbitraires Tailwind hors globals.css", () => {
    const violations: string[] = []
    for (const file of files) {
      const code = stripComments(readFileSync(file, "utf8"))
      const hexMatches = code.match(HEX_COLOR_RE) ?? []
      const twMatches = code.match(ARBITRARY_TW_COLOR_RE) ?? []
      for (const m of [...hexMatches, ...twMatches]) {
        violations.push(`${file}: ${m}`)
      }
    }
    expect(violations).toEqual([])
  })
})

import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const SRC_DIR = "src"
const USE_CLIENT_RE = /^\s*["']use client["']/m
const IMPORT_SERVER_MODULE_RE = /from\s+["'](?:@\/modules\/[^"']+\/server|\.\.?\/[^"']*server)["']/g

function walkSourceFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      results.push(...walkSourceFiles(full))
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry)) {
      results.push(full)
    }
  }
  return results
}

describe("frontières de modules (domain.ts / server.ts)", () => {
  it("interdit à tout composant client d'importer un fichier server.ts de module", () => {
    const violations: string[] = []
    for (const file of walkSourceFiles(SRC_DIR)) {
      const content = readFileSync(file, "utf8")
      if (!USE_CLIENT_RE.test(content)) continue
      const matches = content.match(IMPORT_SERVER_MODULE_RE) ?? []
      for (const m of matches) {
        violations.push(`${file}: ${m}`)
      }
    }
    expect(violations).toEqual([])
  })
})

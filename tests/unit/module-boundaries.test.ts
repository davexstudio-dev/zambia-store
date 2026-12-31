import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const SRC_DIR = "src"
const USE_CLIENT_RE = /^\s*["']use client["']/m
const IMPORT_SERVER_MODULE_RE = /from\s+["'](?:@\/modules\/[^"']+\/server|\.\.?\/[^"']*server)["']/g

const VALUE_IMPORT_RE =
  /(?:^|\n)\s*(?:import|export)\s+(type\s+)?(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/g

function resolveLocal(from: string, specifier: string): string | null {
  let base: string
  if (specifier.startsWith("@/")) base = path.join(SRC_DIR, specifier.slice(2))
  else if (specifier.startsWith(".")) base = path.join(path.dirname(from), specifier)
  else return null
  for (const suffix of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    if (existsSync(base + suffix)) return path.normalize(base + suffix)
  }
  return null
}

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

  it("n'embarque aucun code serveur ou Node.js dans le navigateur, même indirectement", () => {
    const seen = new Set<string>()
    const violations: string[] = []
    const queue = walkSourceFiles(SRC_DIR).filter((file) =>
      USE_CLIENT_RE.test(readFileSync(file, "utf8")),
    )
    for (let file = queue.pop(); file; file = queue.pop()) {
      if (seen.has(file)) continue
      seen.add(file)
      const content = readFileSync(file, "utf8")
      // "use server" files stay on the server: the browser only gets a reference to them.
      if (/^\s*["']use server["']/m.test(content)) continue
      for (const [, typeOnly, specifier = ""] of content.matchAll(VALUE_IMPORT_RE)) {
        if (typeOnly) continue
        if (/^(node:|server-only$|@\/db\b)/.test(specifier)) {
          violations.push(`${file}: ${specifier}`)
          continue
        }
        const target = resolveLocal(file, specifier)
        if (target) queue.push(target)
      }
    }
    expect(violations).toEqual([])
  })

  it("laisse tous les appels Supabase Auth et Storage derrière les routes serveur", () => {
    const seen = new Set<string>()
    const violations: string[] = []
    const queue = walkSourceFiles(SRC_DIR).filter((file) =>
      USE_CLIENT_RE.test(readFileSync(file, "utf8")),
    )
    for (let file = queue.pop(); file; file = queue.pop()) {
      if (seen.has(file)) continue
      seen.add(file)
      const content = readFileSync(file, "utf8")
      if (/^\s*["']use server["']/m.test(content)) continue
      for (const [, typeOnly, specifier = ""] of content.matchAll(VALUE_IMPORT_RE)) {
        if (typeOnly) continue
        if (/^@supabase\/|^@\/lib\/supabase\//.test(specifier)) {
          violations.push(`${file}: ${specifier}`)
          continue
        }
        const target = resolveLocal(file, specifier)
        if (target) queue.push(target)
      }
    }
    expect(violations).toEqual([])
  })
})

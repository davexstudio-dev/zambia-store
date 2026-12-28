import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"

test("les fichiers générés restent hors de Git et Biome utilise LF", () => {
  const biome = JSON.parse(readFileSync("biome.json", "utf8"))
  assert.equal(biome.formatter.lineEnding, "lf")
  assert.match(
    execFileSync("git", ["check-attr", "eol", "--", "src/app/page.tsx"], { encoding: "utf8" }),
    /eol: lf/,
  )
  assert.match(readFileSync(".env.schema", "utf8"), /@generateTypes\(lang=ts, path=env\.d\.ts\)/)
  assert.ok(existsSync("env.d.ts"), "Varlock doit générer les types")
  assert.equal(execFileSync("git", ["ls-files", "--", "env.d.ts"], { encoding: "utf8" }).trim(), "")
  assert.equal(
    execFileSync("git", ["check-ignore", "env.d.ts"], { encoding: "utf8" }).trim(),
    "env.d.ts",
  )
})

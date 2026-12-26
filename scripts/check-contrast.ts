// Contrôle des contrastes WCAG des jetons de couleur d'un projet (clair et sombre).
// Usage : bun check-contrast.ts --tokens <fichier.css> [--config <contrast.config.json>] [--dark-selector .dark]
// Sans configuration : couples shadcn standards (foreground/background, primary-foreground/primary, …)
// et couples `status-<nom>` / `status-<nom>-bg` détectés automatiquement.
// Couleurs lues : oklch(L C H), #rgb, #rrggbb, rgb(r g b). Le calcul est celui de WCAG 2.x.
// Configuration : { "levels": { "body": 7, "text": 4.5, "ui": 3 },
//                   "pairs": [["foreground","background","body","texte courant"], …] }
import { readFileSync } from "node:fs"

type Rgb = [number, number, number]
const args = process.argv.slice(2)
const opt = (name: string, fallback?: string) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : fallback
}
const tokensPath = opt("tokens")
if (!tokensPath) {
  console.error(
    "Usage : bun check-contrast.ts --tokens <fichier.css> [--config <fichier.json>] [--dark-selector .dark]",
  )
  process.exit(2)
}
const css = readFileSync(tokensPath, "utf8")
const config = opt("config") ? JSON.parse(readFileSync(opt("config")!, "utf8")) : {}
const levels: Record<string, number> = { body: 7, text: 4.5, ui: 3, ...(config.levels ?? {}) }

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) return {}
  const body = css.slice(start, css.indexOf("\n}", start))
  const out: Record<string, string> = {}
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/gi)) out[m[1]] = m[2].trim()
  return out
}

function toLinear(value: string): Rgb | null {
  const v = value.trim()
  let m = v.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/i)
  if (m) {
    const l = Number(m[1]) / (m[2] ? 100 : 1),
      c = Number(m[3]),
      h = (Number(m[4]) * Math.PI) / 180
    const a = c * Math.cos(h),
      b = c * Math.sin(h)
    const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
    const rgb: Rgb = [
      4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
      -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
      -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
    ]
    return rgb.map((x) => Math.min(1, Math.max(0, x))) as Rgb
  }
  m = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  let srgb: number[] | null = null
  if (m) {
    const h =
      m[1].length === 3
        ? m[1]
            .split("")
            .map((c) => c + c)
            .join("")
        : m[1]
    srgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  }
  m = v.match(/^rgb\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i)
  if (m) srgb = [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255]
  if (!srgb) return null
  return srgb.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as Rgb
}

const lum = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b
const ratio = (a: Rgb, b: Rgb) =>
  (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)

const STANDARD: Array<[string, string, string, string]> = [
  ["foreground", "background", "body", "texte courant sur fond"],
  ["card-foreground", "card", "body", "texte d'une carte"],
  ["popover-foreground", "popover", "text", "texte de menu"],
  ["primary-foreground", "primary", "text", "bouton principal"],
  ["secondary-foreground", "secondary", "text", "bouton secondaire"],
  ["muted-foreground", "background", "text", "texte discret sur fond"],
  ["muted-foreground", "muted", "text", "texte discret sur fond discret"],
  ["accent-foreground", "accent", "text", "accent"],
  ["destructive-foreground", "destructive", "text", "action destructive"],
  ["ring", "background", "ui", "anneau de focus"],
  ["input", "background", "ui", "bordure de champ"],
]

let failures = 0,
  checked = 0
for (const [mode, selector] of [
  ["clair", ":root"],
  ["sombre", opt("dark-selector", ".dark")!],
] as const) {
  const tokens = block(selector)
  if (mode === "sombre" && Object.keys(tokens).length === 0) {
    console.log("\nThème sombre absent : contrôle ignoré.")
    continue
  }
  console.log(`\nThème ${mode}`)
  const statusPairs: Array<[string, string, string, string]> = Object.keys(tokens)
    .filter((k) => /^status-[a-z0-9-]+$/.test(k) && !k.endsWith("-bg") && tokens[`${k}-bg`])
    .map((k): [string, string, string, string] => [
      k,
      `${k}-bg`,
      "text",
      k.replace("status-", "statut "),
    ])
  const pairs = config.pairs ?? [...STANDARD, ...statusPairs]
  for (const [fg, bg, level, label] of pairs) {
    const min = levels[level] ?? Number(level)
    const a = tokens[fg] && toLinear(tokens[fg])
    const b = tokens[bg] && toLinear(tokens[bg])
    if (!a || !b) {
      if (config.pairs) {
        console.log(`  ?  illisible ou absent : ${fg} / ${bg}`)
        failures++
      }
      continue // couple standard absent du projet : ignoré
    }
    const r = ratio(a, b)
    const ok = r >= min
    checked++
    if (!ok) failures++
    console.log(`  ${ok ? "OK" : "KO"} ${r.toFixed(2).padStart(5)}:1 (min ${min})  ${label}`)
  }
}
console.log(
  failures
    ? `\n${failures} contraste(s) insuffisant(s) sur ${checked}.`
    : `\nTous les contrastes sont conformes (${checked} couples).`,
)
process.exit(failures ? 1 : 0)

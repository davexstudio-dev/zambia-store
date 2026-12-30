"use client"

import { useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { FormField } from "@/components/molecules/form-field"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import type { Locale } from "@/lib/i18n/config"
import { useHydrated } from "@/lib/use-hydrated"
import { cn } from "@/lib/utils"
import { generateProceduralDesigns, type ProceduralDesign } from "@/modules/studio/domain"
import { useFavoritesStore } from "@/stores/favorites-store"

const COPY = {
  fr: {
    heading: "Studio créatif",
    intro:
      "Les motifs et l'animation de photo sont simulés dans votre navigateur. Aucun service externe n'est appelé et aucune image n'est envoyée.",
    keyword: "Mot-clé du motif",
    keywordHint: "Facultatif. Graine en cours : {seed} ; saisissez-la pour retrouver ces motifs.",
    regenerate: "Régénérer",
    localOnly: "Les favoris restent sur cet appareil : ils ne sont pas synchronisés.",
    pattern: "Motif",
    patterns: { grid: "Grille", stripes: "Rayures", rings: "Cercles" },
    cut: "Coupe",
    cuts: { classique: "Classique", col_v: "Col V", oversize: "Oversize", polo: "Polo" },
    color: "Couleur",
    colors: { noir: "Noir", blanc: "Blanc", citron: "Jaune-vert" },
    tee: "Aperçu du tee-shirt",
    add: "Ajouter aux favoris",
    remove: "Retirer des favoris",
    removeShort: "Retirer",
    favorites: "Mes favoris (sur cet appareil)",
    none: "Aucun favori pour le moment. Ajoutez un motif pour le retrouver.",
    photo: "Photo animée",
    photoHint:
      "Démonstration : votre photo est animée à l'écran avec la marque. Aucune vidéo n'est produite ni envoyée.",
    file: "Photo à animer",
    badPhoto: "Choisissez une image PNG, JPEG ou WebP lisible.",
    preview: "Aperçu animé",
    previewEmpty: "L'aperçu s'affiche ici.",
  },
  en: {
    heading: "Creative studio",
    intro:
      "Designs and the photo animation are simulated in your browser. No external service is called and no image is uploaded.",
    keyword: "Design keyword",
    keywordHint: "Optional. Current seed: {seed}; type it to get these designs again.",
    regenerate: "Regenerate",
    localOnly: "Favourites stay on this device: they are not synced.",
    pattern: "Design",
    patterns: { grid: "Grid", stripes: "Stripes", rings: "Rings" },
    cut: "Cut",
    cuts: { classique: "Classic", col_v: "V-neck", oversize: "Oversize", polo: "Polo" },
    color: "Colour",
    colors: { noir: "Black", blanc: "White", citron: "Lime" },
    tee: "T-shirt preview",
    add: "Add to favourites",
    remove: "Remove from favourites",
    removeShort: "Remove",
    favorites: "My favourites (on this device)",
    none: "No favourite yet. Add a design to find it again.",
    photo: "Animated photo",
    photoHint:
      "Demonstration: your photo is animated on screen with the brand. No video is produced or sent.",
    file: "Photo to animate",
    badPhoto: "Choose a readable PNG, JPEG or WebP image.",
    preview: "Animated preview",
    previewEmpty: "The preview appears here.",
  },
} satisfies Record<Locale, unknown>

const CUTS = ["classique", "col_v", "oversize", "polo"] as const
/** Teintes d'aperçu, prises dans les jetons : `ink` garde le motif lisible sur le vêtement. */
const TINTS = {
  noir: { fill: "var(--foreground)", ink: "text-primary", dot: "bg-foreground" },
  blanc: { fill: "var(--background)", ink: "text-foreground", dot: "bg-background" },
  citron: { fill: "var(--primary)", ink: "text-foreground", dot: "bg-primary" },
} as const
type TintId = keyof typeof TINTS
const TINT_IDS = Object.keys(TINTS) as TintId[]

const newSeed = () => Math.random().toString(36).slice(2, 8).toUpperCase()

const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"]

function Motif({ design, className }: { design: ProceduralDesign; className?: string }) {
  const clip = useId()
  const gap = design.gap ?? 20
  const lines = Array.from({ length: Math.ceil(100 / gap) }, (_, i) => gap / 2 + i * gap)
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 100 100">
      <clipPath id={clip}>
        <rect height="100" width="100" />
      </clipPath>
      <g
        clipPath={`url(#${clip})`}
        fill="none"
        stroke="currentColor"
        strokeWidth={design.stroke ?? 5}
      >
        <g transform={`rotate(${design.angle} 50 50)`}>
          {design.pattern === "rings"
            ? lines.map((step) => <circle cx="50" cy="50" key={step} r={step / 2} />)
            : lines.map((step) => <path d={`M${step} -30V130`} key={step} />)}
          {design.pattern === "grid" &&
            lines.map((step) => <path d={`M-30 ${step}H130`} key={step} />)}
        </g>
      </g>
    </svg>
  )
}

/** Choix unique : option active en noir plein, jamais par la couleur seule. */
function Choices<T extends string | number>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: readonly { id: T; label: string; dot?: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            aria-pressed={option.id === value}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 border px-3 text-sm font-semibold transition-colors duration-[var(--duration-quick)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              option.id === value
                ? "border-foreground bg-foreground text-background"
                : "border-input bg-background hover:bg-muted",
            )}
            key={option.id}
            onClick={() => onChange(option.id)}
            type="button"
          >
            {option.dot && (
              <span aria-hidden="true" className={cn("size-4 border border-input", option.dot)} />
            )}
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Photo animée localement, sur un canvas : rien ne quitte l'appareil. */
function AnimatedPhoto({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  const [photo, setPhoto] = useState<File | null>(null)
  const [refused, setRefused] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!photo || !canvas) return
    let active = true
    createImageBitmap(photo)
      .then((bitmap) => {
        if (active) {
          canvas.width = bitmap.width
          canvas.height = bitmap.height
          canvas.getContext("2d")?.drawImage(bitmap, 0, 0)
        }
        bitmap.close()
      })
      .catch(() => {
        if (!active) return
        setPhoto(null)
        setRefused(true)
      })
    return () => {
      active = false
    }
  }, [photo])

  return (
    <section className="grid gap-6 border-t border-border pt-8 sm:grid-cols-2 sm:items-start">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold">{t.photo}</h2>
          <TransparencyBadge mode="simulated" />
        </div>
        <p className="text-base">{t.photoHint}</p>
        <FormField
          accept={PHOTO_TYPES.join(",")}
          error={refused ? t.badPhoto : null}
          id="studio-photo"
          label={t.file}
          onChange={(event) => {
            const file = event.target.files?.[0]
            const accepted = file && PHOTO_TYPES.includes(file.type)
            setPhoto(accepted ? file : null)
            setRefused(Boolean(file) && !accepted)
          }}
          type="file"
        />
      </div>
      <figure className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-muted">
        {photo ? (
          <canvas
            aria-label={t.preview}
            className="size-full object-cover motion-safe:animate-studio-zoom"
            ref={canvasRef}
            role="img"
          />
        ) : (
          <p className="px-6 text-center text-sm">{t.previewEmpty}</p>
        )}
        <figcaption className="absolute inset-x-0 bottom-0 bg-background/90 px-3 py-2 text-sm font-bold">
          ZAMBIA STORE
        </figcaption>
      </figure>
    </section>
  )
}

/** Studio « établi » : les réglages à côté d'un grand aperçu, puis favoris et photo animée. */
export function StudioSimulatedPanel({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  const hydrated = useHydrated()
  // Tirée après le montage : le rendu serveur ne doit pas figer une graine.
  const [seed, setSeed] = useState("")
  const [keyword, setKeyword] = useState("")
  useEffect(() => setSeed(newSeed()), [])
  const [index, setIndex] = useState(0)
  const [cut, setCut] = useState<(typeof CUTS)[number]>("oversize")
  const [tintId, setTintId] = useState<TintId>("noir")
  const { designs: stored, toggle } = useFavoritesStore()
  const favorites = hydrated ? stored : []
  const designs = generateProceduralDesigns(keyword.trim() || seed)
  const design = designs[index] ?? (designs[0] as ProceduralDesign)
  const isFavorite = favorites.some((entry) => entry.id === design.id)
  const tint = TINTS[tintId]

  return (
    <div className="space-y-12">
      <div className="grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-x-12">
        <header className="space-y-3 lg:col-span-2">
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            {t.heading}
          </h1>
          <div className="space-y-2">
            <TransparencyBadge mode="simulated" />
            <p className="max-w-prose text-base">{t.intro}</p>
          </div>
        </header>
        <div className="space-y-6 max-lg:order-last">
          <FormField
            hint={t.keywordHint.replace("{seed}", seed || "…")}
            id="studio-keyword"
            label={t.keyword}
            maxLength={40}
            onValueChange={setKeyword}
            value={keyword}
          />
          <Button
            className="w-full"
            onClick={() => {
              setKeyword("")
              setSeed(newSeed())
            }}
            size="touch"
            type="button"
            variant="outline"
          >
            {t.regenerate}
          </Button>
          <Choices
            legend={t.pattern}
            onChange={setIndex}
            options={designs.map((entry, id) => ({ id, label: t.patterns[entry.pattern] }))}
            value={index}
          />
          <Choices
            legend={t.cut}
            onChange={setCut}
            options={CUTS.map((id) => ({ id, label: t.cuts[id] }))}
            value={cut}
          />
          <Choices
            legend={t.color}
            onChange={setTintId}
            options={TINT_IDS.map((id) => ({ id, label: t.colors[id], dot: TINTS[id].dot }))}
            value={tintId}
          />
          <Button
            aria-pressed={isFavorite}
            className={cn("w-full", isFavorite && "bg-primary text-primary-foreground")}
            onClick={() => toggle(design)}
            size="touch"
            type="button"
          >
            {isFavorite ? t.remove : t.add}
          </Button>
        </div>
        <div className="flex items-center justify-center bg-muted p-4 lg:h-full lg:min-h-[32rem]">
          <div
            aria-label={`${t.tee} : ${t.cuts[cut]}, ${t.colors[tintId]}, ${t.patterns[design.pattern]}`}
            className="relative aspect-square w-full max-w-72 lg:max-w-[30rem]"
            role="img"
          >
            <TeeSilhouetteSvg className="size-full" hex={tint.fill} styleId={cut} />
            <Motif
              className={cn("absolute top-[42%] left-[36%] w-[28%]", tint.ink)}
              design={design}
            />
          </div>
        </div>
      </div>

      <section className="space-y-4 border-t border-border pt-8">
        <h2 className="text-xl font-bold">{t.favorites}</h2>
        <p className="text-sm text-muted-foreground">{t.localOnly}</p>
        {favorites.length === 0 ? (
          <p className="text-base">{t.none}</p>
        ) : (
          <ul className="flex flex-wrap gap-4">
            {favorites.map((entry) => {
              const label = `${entry.seedText}, ${t.patterns[entry.pattern].toLowerCase()}`
              return (
                <li className="w-32 space-y-2" key={entry.id}>
                  <Motif className="w-full bg-muted p-3" design={entry} />
                  <p className="truncate text-sm font-semibold" title={label}>
                    {label}
                  </p>
                  <Button
                    aria-label={`${t.removeShort} ${label}`}
                    className="w-full"
                    onClick={() => toggle(entry)}
                    size="touch-sm"
                    type="button"
                    variant="secondary"
                  >
                    {t.removeShort}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <AnimatedPhoto locale={locale} />
    </div>
  )
}

"use client"

import { useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import { cn } from "@/lib/utils"
import { generateProceduralDesigns, type ProceduralDesign } from "@/modules/studio/domain"
import { ACTION_CLASS, Field, QUIET_CLASS, TITLE_CLASS } from "./shared"
import type { VariantKey } from "./variants"

const CUTS = [
  { id: "classique", label: "Col rond" },
  { id: "col_v", label: "Col V" },
  { id: "oversize", label: "Oversize" },
  { id: "polo", label: "Polo" },
]
const TINTS = [
  {
    id: "noir",
    label: "Noir",
    fill: "var(--foreground)",
    ink: "text-primary",
    dot: "bg-foreground",
    canvas: "bg-primary text-background",
  },
  {
    id: "blanc",
    label: "Blanc",
    fill: "var(--background)",
    ink: "text-foreground",
    dot: "bg-background",
    canvas: "bg-foreground text-primary",
  },
  {
    id: "citron",
    label: "Jaune-vert",
    fill: "var(--primary)",
    ink: "text-foreground",
    dot: "bg-primary",
    canvas: "bg-foreground text-background",
  },
] as const
type Tint = (typeof TINTS)[number]

const PATTERNS = { grid: "Grille", stripes: "Rayures", rings: "Cercles" }
const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"]

function useStudio(initialTint: Tint["id"]) {
  const [seed, setSeed] = useState("ZAMBIA")
  const [index, setIndex] = useState(0)
  const [cut, setCut] = useState("oversize")
  const [tintId, setTintId] = useState<Tint["id"]>(initialTint)
  const [favorites, setFavorites] = useState<readonly ProceduralDesign[]>([])
  const designs = generateProceduralDesigns(seed)
  const design = designs[index] ?? (designs[0] as ProceduralDesign)
  return {
    seed,
    setSeed,
    index,
    setIndex,
    cut,
    setCut,
    tint: TINTS.find((tint) => tint.id === tintId) ?? TINTS[0],
    setTintId,
    designs,
    design,
    favorites,
    isFavorite: (id: string) => favorites.some((entry) => entry.id === id),
    toggle: (entry: ProceduralDesign) =>
      setFavorites((previous) =>
        previous.some((saved) => saved.id === entry.id)
          ? previous.filter((saved) => saved.id !== entry.id)
          : [...previous, entry],
      ),
  }
}
type Studio = ReturnType<typeof useStudio>

const LINES = [10, 30, 50, 70, 90]

function Motif({ design, className }: { design: ProceduralDesign; className?: string }) {
  const clip = useId()
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 100 100">
      <clipPath id={clip}>
        <rect height="100" width="100" />
      </clipPath>
      <g clipPath={`url(#${clip})`} fill="none" stroke="currentColor" strokeWidth="5">
        <g transform={`rotate(${design.angle} 50 50)`}>
          {design.pattern === "rings"
            ? LINES.map((step) => <circle cx="50" cy="50" key={step} r={step / 2} />)
            : LINES.map((step) => <path d={`M${step} -30V130`} key={step} />)}
          {design.pattern === "grid" &&
            LINES.map((step) => <path d={`M-30 ${step}H130`} key={step} />)}
        </g>
      </g>
    </svg>
  )
}

function TeeWithMotif({
  design,
  cut,
  tint,
  className,
}: {
  design: ProceduralDesign
  cut: string
  tint: Tint
  className?: string
}) {
  return (
    <div className={cn("relative aspect-square", className)}>
      <TeeSilhouetteSvg className="size-full" hex={tint.fill} styleId={cut} />
      <Motif className={cn("absolute top-[42%] left-[36%] w-[28%]", tint.ink)} design={design} />
    </div>
  )
}

function SimulatedNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex max-w-prose flex-wrap items-center gap-2 text-sm", className)}>
      <TransparencyBadge mode="simulated" />
      Motifs et animation simulés dans votre navigateur. Aucune image n&apos;est envoyée.
    </p>
  )
}

function KeywordField({
  model,
  className,
  inputClassName,
}: {
  model: Studio
  className?: string
  inputClassName?: string
}) {
  return (
    <Field
      className={className}
      id="proto-keyword"
      inputClassName={inputClassName}
      label="Mot-clé du motif"
      maxLength={40}
      onValueChange={model.setSeed}
      value={model.seed}
    />
  )
}

function FavoriteButton({
  model,
  design,
  className,
  compact,
}: {
  model: Studio
  design: ProceduralDesign
  className?: string
  compact?: boolean
}) {
  const saved = model.isFavorite(design.id)
  const label = saved ? "Retirer des favoris" : "Ajouter aux favoris"
  return (
    <Button
      aria-label={compact ? `${label} : ${PATTERNS[design.pattern]}` : undefined}
      aria-pressed={saved}
      className={cn(
        compact ? "min-h-11 w-full px-2 text-sm font-semibold" : ACTION_CLASS,
        saved && "bg-primary text-primary-foreground",
        className,
      )}
      onClick={() => model.toggle(design)}
      type="button"
    >
      {compact ? (saved ? "Retirer" : "Garder") : label}
    </Button>
  )
}

/** Choix unique : option active en noir plein, jamais par la couleur seule. */
function Choices<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  className,
  onDark,
}: {
  legend: string
  options: readonly { id: T; label: string; dot?: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
  /** Fond noir : l'option active passe en blanc plein. */
  onDark?: boolean
}) {
  return (
    <fieldset className={className}>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            aria-pressed={option.id === value}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 border px-3 text-sm font-semibold transition-colors duration-[var(--duration-quick)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current",
              (option.id === value) !== Boolean(onDark)
                ? "bg-foreground text-background"
                : "bg-background text-foreground",
              onDark
                ? "border-background"
                : option.id === value
                  ? "border-foreground"
                  : "border-input hover:bg-muted",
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

function DesignChoices({ model, className }: { model: Studio; className?: string }) {
  return (
    <Choices
      className={className}
      legend="Motif"
      onChange={model.setIndex}
      options={model.designs.map((design, id) => ({ id, label: PATTERNS[design.pattern] }))}
      value={model.index}
    />
  )
}
function CutChoices({ model }: { model: Studio }) {
  return <Choices legend="Coupe" onChange={model.setCut} options={CUTS} value={model.cut} />
}
function TintChoices({ model }: { model: Studio }) {
  return (
    <Choices legend="Couleur" onChange={model.setTintId} options={TINTS} value={model.tint.id} />
  )
}

function Favorites({ model, className }: { model: Studio; className?: string }) {
  return (
    <section className={cn("space-y-3", className)}>
      <h2 className="text-xl font-bold">Mes favoris</h2>
      {model.favorites.length === 0 ? (
        <p className="text-base">
          Aucun favori pour le moment. Ajoutez un motif pour le retrouver.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-3">
          {model.favorites.map((design) => (
            <li className="w-28 space-y-2" key={design.id}>
              <Motif className="w-full bg-muted p-3 text-foreground" design={design} />
              <p className="truncate text-sm font-semibold">
                {design.seedText}, {PATTERNS[design.pattern].toLowerCase()}
              </p>
              <Button
                className={cn(QUIET_CLASS, "w-full")}
                onClick={() => model.toggle(design)}
                type="button"
                variant="secondary"
              >
                Retirer
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Photo animée localement, sur un canvas : rien ne quitte l'appareil. */
function AnimatedPhoto({ className, heading = true }: { className?: string; heading?: boolean }) {
  const [photo, setPhoto] = useState<File | null>(null)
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
        if (active) setPhoto(null)
      })
    return () => {
      active = false
    }
  }, [photo])

  return (
    <section className={cn("grid gap-5 sm:grid-cols-2 sm:items-start", className)}>
      <div className="space-y-3">
        {heading && <h2 className="text-xl font-bold">Photo animée</h2>}
        <p className="text-base">Votre photo s&apos;anime à l&apos;écran avec la marque.</p>
        <Label className="text-sm font-semibold" htmlFor="proto-photo">
          Photo à animer
        </Label>
        <Input
          accept={PHOTO_TYPES.join(",")}
          className="h-12 bg-background px-3 py-2.5 text-sm text-foreground file:mr-3 file:text-sm md:text-sm"
          id="proto-photo"
          onChange={(event) => {
            const file = event.target.files?.[0]
            setPhoto(file && PHOTO_TYPES.includes(file.type) ? file : null)
          }}
          type="file"
        />
      </div>
      <figure className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-muted text-foreground">
        {photo ? (
          <canvas
            aria-label="Aperçu animé"
            className="size-full object-cover motion-safe:animate-studio-zoom"
            ref={canvasRef}
            role="img"
          />
        ) : (
          <p className="px-6 text-center text-sm">L&apos;aperçu s&apos;affiche ici.</p>
        )}
        <figcaption className="absolute inset-x-0 bottom-0 bg-background/90 px-3 py-2 text-sm font-bold">
          ZAMBIA STORE
        </figcaption>
      </figure>
    </section>
  )
}

/** A : trois motifs en colonnes, quatre coupes en lignes, tout se compare d'un regard. */
function VariantA({ model }: { model: Studio }) {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className={TITLE_CLASS}>Studio créatif</h1>
        <SimulatedNote />
      </div>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,20rem)_auto] sm:items-end sm:gap-8">
        <KeywordField model={model} />
        <TintChoices model={model} />
      </div>
      <table className="w-full table-fixed text-sm">
        <caption className="sr-only">Motifs par coupe</caption>
        <thead>
          <tr className="border-b-2 border-foreground">
            <th className="w-16 sm:w-28">
              <span className="sr-only">Coupe</span>
            </th>
            {model.designs.map((design) => (
              <th className="space-y-2 px-1 pb-3 font-bold sm:px-3" key={design.id} scope="col">
                <span className="block">{PATTERNS[design.pattern]}</span>
                <FavoriteButton compact design={design} model={model} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CUTS.map((cut) => (
            <tr className="border-b border-border" key={cut.id}>
              <th className="text-left font-semibold" scope="row">
                {cut.label}
              </th>
              {model.designs.map((design) => (
                <td className="p-1 sm:px-3" key={design.id}>
                  <TeeWithMotif
                    className="mx-auto max-w-44"
                    cut={cut.id}
                    design={design}
                    tint={model.tint}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Favorites model={model} />
      <AnimatedPhoto className="border-t border-border pt-8" />
    </div>
  )
}

/** B : réglages à gauche, grand aperçu à droite, favoris dessous. */
function VariantB({ model }: { model: Studio }) {
  return (
    <div className="space-y-12">
      <div className="grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-x-12">
        <div className="space-y-3 lg:col-span-2">
          <h1 className={TITLE_CLASS}>Studio créatif</h1>
          <SimulatedNote />
        </div>
        <div className="space-y-6 max-lg:order-last">
          <KeywordField model={model} />
          <DesignChoices model={model} />
          <CutChoices model={model} />
          <TintChoices model={model} />
          <FavoriteButton className="w-full" design={model.design} model={model} />
        </div>
        <div className="flex items-center justify-center bg-muted p-4 lg:h-full lg:min-h-[32rem]">
          <TeeWithMotif
            className="w-full max-w-72 lg:max-w-[30rem]"
            cut={model.cut}
            design={model.design}
            tint={model.tint}
          />
        </div>
      </div>
      <Favorites className="border-t border-border pt-8" model={model} />
      <AnimatedPhoto className="border-t border-border pt-8" />
    </div>
  )
}

/** C : un seul motif en scène ; on garde ou on passe au suivant. */
function VariantC({ model }: { model: Studio }) {
  const total = model.designs.length
  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div className="space-y-3">
        <h1 className={TITLE_CLASS}>Studio créatif</h1>
        <SimulatedNote />
      </div>
      <KeywordField model={model} />
      <div className="bg-primary p-4 text-primary-foreground">
        <TeeWithMotif
          className="mx-auto max-w-sm"
          cut={model.cut}
          design={model.design}
          tint={TINTS[0]}
        />
        <p aria-live="polite" className="text-center text-base font-bold tabular-nums">
          {PATTERNS[model.design.pattern]}, motif {model.index + 1} sur {total}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button
          className={cn(ACTION_CLASS, "px-3")}
          onClick={() => model.setIndex((model.index + 1) % total)}
          type="button"
          variant="secondary"
        >
          Motif suivant
        </Button>
        <FavoriteButton className="px-3" design={model.design} model={model} />
      </div>
      <CutChoices model={model} />
      <Favorites model={model} />
      <AnimatedPhoto className="border-t border-border pt-8" />
    </div>
  )
}

/** D : le mot-clé est le titre ; les trois motifs réagissent dessous. */
function VariantD({ model }: { model: Studio }) {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-xl font-bold">Studio créatif</h1>
        <SimulatedNote />
      </div>
      <KeywordField
        inputClassName="h-auto border-0 border-b-2 border-foreground px-0 py-1 text-5xl font-bold tracking-tight focus-visible:ring-0 sm:text-7xl md:text-7xl lg:text-8xl"
        model={model}
      />
      <ul className="-mx-4 grid bg-primary text-primary-foreground sm:-mx-6 sm:grid-cols-3">
        {model.designs.map((design) => (
          <li
            className="space-y-4 border-foreground/20 p-6 max-sm:border-b sm:border-r sm:last:border-r-0"
            key={design.id}
          >
            <Motif className="mx-auto w-full max-w-64" design={design} />
            <p className="text-lg font-bold">{PATTERNS[design.pattern]}</p>
            <FavoriteButton
              className="w-full aria-pressed:bg-foreground aria-pressed:text-background"
              design={design}
              model={model}
            />
          </li>
        ))}
      </ul>
      <Favorites model={model} />
      <AnimatedPhoto className="border-t border-border pt-8" />
    </div>
  )
}

/** E : le motif remplit la toile noire, le vêtement flotte devant. */
function VariantE({ model }: { model: Studio }) {
  const [mode, setMode] = useState<"motifs" | "photo">("motifs")
  return (
    <div className="-mx-4 -my-8 bg-foreground text-background sm:-mx-6">
      <div className="flex flex-wrap items-end justify-between gap-5 px-4 py-6 sm:px-6">
        <div className="space-y-3">
          <h1 className={TITLE_CLASS}>Studio créatif</h1>
          <SimulatedNote />
        </div>
        <Choices
          legend="Afficher"
          onDark
          onChange={setMode}
          options={[
            { id: "motifs", label: "Motifs" },
            { id: "photo", label: "Photo animée" },
          ]}
          value={mode}
        />
      </div>
      {mode === "photo" ? (
        <AnimatedPhoto className="px-4 pt-6 pb-16 sm:px-6" />
      ) : (
        <>
          <div
            className={cn(
              "relative flex h-[26rem] items-center justify-center overflow-hidden sm:h-[34rem]",
              model.tint.canvas,
            )}
          >
            <Motif
              className="absolute top-1/2 left-1/2 w-[max(100%,48rem)] -translate-x-1/2 -translate-y-1/2"
              design={model.design}
            />
            <TeeWithMotif
              className="relative w-80 text-foreground sm:w-[28rem]"
              cut={model.cut}
              design={model.design}
              tint={model.tint}
            />
          </div>
          <div className="grid gap-6 bg-background px-4 py-6 text-foreground sm:px-6 md:grid-cols-2 lg:grid-cols-[1fr_auto_auto]">
            <KeywordField model={model} />
            <DesignChoices model={model} />
            <TintChoices model={model} />
            <div className="md:col-span-2">
              <CutChoices model={model} />
            </div>
            <FavoriteButton className="self-end" design={model.design} model={model} />
            <Favorites
              className="border-t border-border pt-6 pb-8 md:col-span-full"
              model={model}
            />
          </div>
        </>
      )}
    </div>
  )
}

const VARIANTS = { A: VariantA, B: VariantB, C: VariantC, D: VariantD, E: VariantE }

export function StudioVariant({ variant }: { variant: VariantKey }) {
  const model = useStudio(variant === "E" ? "blanc" : "noir")
  const Variant = VARIANTS[variant]
  return <Variant model={model} />
}

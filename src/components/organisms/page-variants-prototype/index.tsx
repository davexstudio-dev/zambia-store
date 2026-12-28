"use client"

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { usePathname, useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import { cn } from "@/lib/utils"
import { SAV_STAGES, type SavStage, SavVariant } from "./sav"
import { StudioVariant } from "./studio"
import { TRACKING_STAGES, type TrackingStage, TrackingVariant } from "./suivi"
import { VARIANT_KEYS, VARIANT_PAGES, type VariantKey, type VariantPage } from "./variants"

function useStages() {
  const [tracking, setTracking] = useState<TrackingStage>("recue")
  const [sav, setSav] = useState<SavStage>("nouvelle")
  return { tracking, setTracking, sav, setSav }
}
type Stages = ReturnType<typeof useStages>

function VariantBody({
  page,
  variant,
  stages,
}: {
  page: VariantPage
  variant: VariantKey
  stages: Stages
}) {
  if (page === "suivi") {
    return (
      <TrackingVariant setStage={stages.setTracking} stage={stages.tracking} variant={variant} />
    )
  }
  if (page === "sav") {
    return <SavVariant setStage={stages.setSav} stage={stages.sav} variant={variant} />
  }
  return <StudioVariant variant={variant} />
}

function StageSelect({
  page,
  stages,
  className,
}: {
  page: VariantPage
  stages: Stages
  className?: string
}) {
  if (page === "studio") return null
  const options = Object.entries(page === "suivi" ? TRACKING_STAGES : SAV_STAGES)
  return (
    <select
      aria-label="État affiché"
      className={cn("min-h-11 max-w-36 border px-2 text-sm font-semibold", className)}
      onChange={(event) =>
        page === "suivi"
          ? stages.setTracking(event.target.value as TrackingStage)
          : stages.setSav(event.target.value as SavStage)
      }
      value={page === "suivi" ? stages.tracking : stages.sav}
    >
      {options.map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  )
}

/** Variante en place sur la vraie route, avec le commutateur flottant du prototype. */
export function PageVariantsPrototype({
  page,
  variant,
}: {
  page: VariantPage
  variant: VariantKey
}) {
  const router = useRouter()
  const pathname = usePathname()
  const stages = useStages()

  const move = useCallback(
    (offset: number) => {
      const index = VARIANT_KEYS.indexOf(variant) + offset + VARIANT_KEYS.length
      router.replace(`${pathname}?variant=${VARIANT_KEYS[index % VARIANT_KEYS.length]}`, {
        scroll: false,
      })
    },
    [pathname, router, variant],
  )

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target?.closest("input, textarea, select, [contenteditable]")) return
      if (event.key === "ArrowRight") move(1)
      if (event.key === "ArrowLeft") move(-1)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [move])

  const arrow =
    "flex size-11 items-center justify-center hover:bg-background/20 focus-visible:outline-2 focus-visible:outline-primary"
  return (
    <div className="pb-20">
      <VariantBody key={variant} page={page} stages={stages} variant={variant} />
      <nav
        aria-label="Commutateur de variantes (prototype)"
        className="fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-1 border border-background/40 bg-foreground p-1 text-background"
      >
        <button
          aria-label="Variante précédente"
          className={arrow}
          onClick={() => move(-1)}
          type="button"
        >
          <HugeiconsIcon aria-hidden="true" icon={ArrowLeft01Icon} strokeWidth={2} />
        </button>
        <span className="min-w-0 px-1 text-center text-sm font-bold">
          {variant} ({VARIANT_PAGES[page].variants[variant]})
        </span>
        <button
          aria-label="Variante suivante"
          className={arrow}
          onClick={() => move(1)}
          type="button"
        >
          <HugeiconsIcon aria-hidden="true" icon={ArrowRight01Icon} strokeWidth={2} />
        </button>
        <StageSelect
          className="border-background/40 bg-foreground text-background"
          page={page}
          stages={stages}
        />
      </nav>
    </div>
  )
}

/** Aperçu des 15 variantes dans /design-system, avec le lien vers la vraie route. */
export function PageVariantsGallery() {
  const [page, setPage] = useState<VariantPage>("suivi")
  const [variant, setVariant] = useState<VariantKey>(VARIANT_PAGES.suivi.recommended)
  const stages = useStages()
  const current = VARIANT_PAGES[page]
  const option = (active: boolean) =>
    cn(
      "min-h-11 border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      active ? "border-foreground bg-foreground text-background" : "border-input hover:bg-muted",
    )
  return (
    <div className="w-full min-w-0 space-y-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-semibold">Page</legend>
        {(Object.keys(VARIANT_PAGES) as VariantPage[]).map((key) => (
          <button
            aria-pressed={key === page}
            className={option(key === page)}
            key={key}
            onClick={() => {
              setPage(key)
              setVariant(VARIANT_PAGES[key].recommended)
            }}
            type="button"
          >
            {VARIANT_PAGES[key].label}
          </button>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-semibold">Variante</legend>
        {VARIANT_KEYS.map((key) => (
          <button
            aria-pressed={key === variant}
            className={option(key === variant)}
            key={key}
            onClick={() => setVariant(key)}
            type="button"
          >
            {key} ({current.variants[key]}){key === current.recommended && ", recommandée"}
          </button>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <StageSelect className="border-input" page={page} stages={stages} />
        <a
          className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
          href={`/fr/${page}?variant=${variant}`}
        >
          Ouvrir sur la vraie page
        </a>
      </div>
      <div className="overflow-hidden border border-border px-4 py-8 sm:px-6">
        <VariantBody key={`${page}-${variant}`} page={page} stages={stages} variant={variant} />
      </div>
    </div>
  )
}

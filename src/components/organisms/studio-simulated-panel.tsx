"use client"

import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import type { Locale } from "@/lib/i18n/config"
import { useHydrated } from "@/lib/use-hydrated"
import { generateProceduralDesigns, type ProceduralDesign } from "@/modules/studio/domain"
import { useFavoritesStore } from "@/stores/favorites-store"

const COPY = {
  fr: {
    title: "Studio créatif (simulé)",
    intro:
      "Les motifs procéduraux et l'animation de photo sont simulés dans votre navigateur. Aucun service externe n'est appelé et aucune image n'est envoyée.",
    designs: "Motifs procéduraux",
    designsHint: "Saisissez un mot-clé pour générer trois variantes géométriques.",
    keyword: "Mot-clé du motif",
    add: "Ajouter aux favoris",
    remove: "Retirer des favoris",
    favorites: "Mes favoris (sur cet appareil)",
    none: "Aucun favori pour le moment.",
    photo: "Photo animée",
    photoHint:
      "Démonstration : votre photo est animée à l'écran avec la marque. Aucune vidéo n'est produite ni envoyée.",
    file: "Photo à animer",
    preview: "Aperçu animé",
    variant: "Variante",
  },
  en: {
    title: "Simulated creative studio",
    intro:
      "Procedural designs and the photo animation are simulated in your browser. No external service is called and no image is uploaded.",
    designs: "Procedural designs",
    designsHint: "Type a keyword to generate three geometric variants.",
    keyword: "Design keyword",
    add: "Add to favourites",
    remove: "Remove from favourites",
    favorites: "My favourites (on this device)",
    none: "No favourite yet.",
    photo: "Animated photo",
    photoHint:
      "Demonstration: your photo is animated on screen with the brand. No video is produced or sent.",
    file: "Photo to animate",
    preview: "Animated preview",
    variant: "Variant",
  },
}

function Pattern({ design }: { design: ProceduralDesign }) {
  const steps = [20, 40, 60, 80]
  return (
    <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-sm bg-muted p-2">
      <TeeSilhouetteSvg
        className="opacity-35"
        hex="currentColor"
        showTexture={false}
        styleId="classique"
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute size-14 rounded-sm bg-background/80 p-1"
        viewBox="0 0 100 100"
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          transform={`rotate(${design.angle} 50 50)`}
        >
          {design.pattern === "rings"
            ? steps.map((step) => <circle cx="50" cy="50" key={step} r={step / 2} />)
            : steps.map((step) => <line key={step} x1={step} x2={step} y1="0" y2="100" />)}
          {design.pattern === "grid" &&
            steps.map((step) => <line key={`h-${step}`} x1="0" x2="100" y1={step} y2={step} />)}
        </g>
      </svg>
    </div>
  )
}

const ALLOWED_PHOTO_TYPES = new Set(["image/png", "image/jpeg", "image/webp"])

export function StudioSimulatedPanel({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  const hydrated = useHydrated()
  const [seed, setSeed] = useState("ZAMBIA")
  const [photo, setPhoto] = useState<File | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const { designs: stored, toggle } = useFavoritesStore()
  const favorites = hydrated ? stored : []
  const designs = generateProceduralDesigns(seed)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!photo || !canvas) return
    let active = true
    createImageBitmap(photo)
      .then((bitmap) => {
        if (!active) {
          bitmap.close()
          return
        }
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        const context = canvas.getContext("2d")
        if (context) {
          context.drawImage(bitmap, 0, 0)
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

  const card = (design: ProceduralDesign) => {
    const isFavorite = favorites.some((entry) => entry.id === design.id)
    const variant = Number(design.id.split("-").at(-1)) + 1
    return (
      <li
        className="rounded-none border-2 border-border bg-background p-3 transition-[border-color,transform,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:-translate-y-0.5 hover:border-foreground hover:shadow-[4px_4px_0_0_var(--foreground)] motion-reduce:transition-none"
        key={design.id}
      >
        <Pattern design={design} />
        <p className="mt-2 text-sm font-medium">
          {design.seedText} — {t.variant} {variant}
        </p>
        <Button
          aria-pressed={isFavorite}
          className="mt-2 min-h-11 w-full font-semibold"
          onClick={() => toggle(design)}
          size="sm"
          type="button"
          variant={isFavorite ? "default" : "outline"}
        >
          {isFavorite ? t.remove : t.add}
        </Button>
      </li>
    )
  }

  return (
    <div className="space-y-6">
      <div className="rounded-none border-2 border-foreground bg-muted/40 p-4 shadow-[4px_4px_0_0_var(--foreground)]">
        <div className="flex items-center gap-2">
          <TransparencyBadge mode="simulated" />
          <h2 className="text-base font-semibold">{t.title}</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{t.intro}</p>
      </div>

      <Card className="rounded-none border-2 border-foreground shadow-[4px_4px_0_0_var(--foreground)]">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">{t.designs}</CardTitle>
            <TransparencyBadge mode="simulated" />
          </div>
          <CardDescription>{t.designsHint}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            aria-label={t.keyword}
            className="min-h-11 max-w-xs text-base"
            maxLength={40}
            onChange={(event) => setSeed(event.target.value)}
            value={seed}
          />
          <ul className="grid gap-3 sm:grid-cols-3">{designs.map(card)}</ul>
        </CardContent>
      </Card>

      <Card className="rounded-none border-2 border-foreground">
        <CardHeader>
          <CardTitle className="text-base">{t.favorites}</CardTitle>
        </CardHeader>
        <CardContent>
          {favorites.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.none}</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-3">{favorites.map(card)}</ul>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-none border-2 border-foreground shadow-[4px_4px_0_0_var(--foreground)]">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">{t.photo}</CardTitle>
            <TransparencyBadge mode="simulated" />
          </div>
          <CardDescription>{t.photoHint}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Label htmlFor="studio-photo">{t.file}</Label>
          <Input
            accept="image/png,image/jpeg,image/webp"
            className="min-h-11 text-base"
            id="studio-photo"
            onChange={(event) => {
              const file = event.target.files?.[0]
              setPhoto(file && ALLOWED_PHOTO_TYPES.has(file.type) ? file : null)
            }}
            type="file"
          />
          {photo && (
            <figure className="relative max-w-sm overflow-hidden rounded-sm border border-border">
              <canvas
                aria-label={t.preview}
                className="block w-full motion-safe:animate-studio-zoom"
                ref={canvasRef}
                role="img"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-background/90 px-3 py-2 text-sm font-bold">
                ZAMBIA STORE
              </figcaption>
            </figure>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

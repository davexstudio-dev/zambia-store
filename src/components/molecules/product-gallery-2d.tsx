"use client"

import { useState } from "react"

import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import { cn } from "@/lib/utils"

export type GalleryAngle = "front" | "back" | "detail"

const ANGLES: readonly GalleryAngle[] = ["front", "back", "detail"]

const COPY = {
  fr: { preview: "Aperçu 2D", front: "Face", back: "Dos", detail: "Détail" },
  en: { preview: "2D preview", front: "Front", back: "Back", detail: "Detail" },
}

export type ProductGallery2DProps = {
  hex: string
  label: string
  styleId: string
  materialId?: string
  locale?: "fr" | "en"
  className?: string
}

/**
 * Galerie 2D vectorielle multi-angles teintée dynamiquement par la couleur, la coupe et le grammage.
 * Aucune dépendance Three.js. Hauteur bornée sur mobile pour garder le prix visible.
 */
export function ProductGallery2D({
  hex,
  label,
  styleId,
  materialId,
  locale = "fr",
  className,
}: ProductGallery2DProps) {
  const t = COPY[locale]
  const [angle, setAngle] = useState<GalleryAngle>("front")

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        aria-label={`${t.preview} ${t[angle]} — ${label}`}
        className="flex h-[min(52vh,360px)] w-full items-center justify-center rounded-sm border border-border bg-muted/40 p-6"
        role="img"
      >
        <TeeSilhouetteSvg
          angle={angle}
          className="max-h-64"
          hex={hex}
          materialId={materialId}
          styleId={styleId}
        />
      </div>

      <div className="flex gap-2">
        {ANGLES.map((item) => {
          const active = item === angle
          return (
            <button
              aria-pressed={active}
              className={cn(
                "min-h-11 flex-1 rounded-sm border border-border bg-background px-3 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active && "border-2 border-accent-ink bg-accent text-accent-foreground",
              )}
              key={item}
              onClick={() => setAngle(item)}
              type="button"
            >
              {t[item]}
            </button>
          )
        })}
      </div>
    </div>
  )
}

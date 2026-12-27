"use client"

import { useState } from "react"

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
  locale?: "fr" | "en"
  className?: string
}

/**
 * Galerie 2D vectorielle multi-angles teintée dynamiquement par la couleur et la coupe.
 * Aucune dépendance Three.js. Hauteur bornée sur mobile pour garder le prix visible.
 */
export function ProductGallery2D({
  hex,
  label,
  styleId,
  locale = "fr",
  className,
}: ProductGallery2DProps) {
  const t = COPY[locale]
  const [angle, setAngle] = useState<GalleryAngle>("front")
  const isOversize = styleId === "oversize"

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        aria-label={`${t.preview} ${t[angle]} — ${label}`}
        className="flex h-[min(52vh,360px)] w-full items-center justify-center rounded-sm border border-border bg-muted/40 p-6"
        role="img"
      >
        <svg aria-hidden="true" className="h-full max-h-64 w-auto" viewBox="0 0 220 220">
          {angle === "detail" ? (
            <g>
              <rect
                fill={hex}
                height="170"
                rx="4"
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeWidth="2"
                width="170"
                x="25"
                y="25"
              />
              <path
                d="M55 70 h110 M55 100 h110 M55 130 h110 M55 160 h110"
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="2"
              />
            </g>
          ) : (
            <path
              d={
                isOversize
                  ? "M65 28 L20 62 L38 102 L58 88 L58 198 L162 198 L162 88 L182 102 L200 62 L155 28 Q110 52 65 28 Z"
                  : "M72 30 L32 60 L48 94 L66 82 L66 196 L154 196 L154 82 L172 94 L188 60 L148 30 Q110 50 72 30 Z"
              }
              fill={hex}
              stroke="currentColor"
              strokeOpacity="0.2"
              strokeWidth="2"
            />
          )}
          {angle === "front" && (
            <path
              d={isOversize ? "M82 32 Q110 62 138 32" : "M84 32 Q110 58 136 32"}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.3"
              strokeWidth="3"
            />
          )}
          {angle === "back" && (
            <path
              d="M84 32 Q110 42 136 32"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.3"
              strokeWidth="3"
            />
          )}
        </svg>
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

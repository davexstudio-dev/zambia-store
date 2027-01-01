"use client"

import Image from "next/image"
import { useState } from "react"

import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import { cn } from "@/lib/utils"
import { PRODUCT_VIEWS, type ProductPhotos, type ProductView } from "@/modules/catalog/domain"

const COPY = {
  fr: {
    preview: "Aperçu 2D",
    front: "Face",
    back: "Dos",
    side: "Côté",
    detail: "Détail",
    photo: "Photo du produit ; sa couleur peut différer de votre choix.",
    drawing: "Modèle simplifié (dessin), en attendant les photos.",
  },
  en: {
    preview: "2D preview",
    front: "Front",
    back: "Back",
    side: "Side",
    detail: "Detail",
    photo: "Product photo; its colour may differ from your choice.",
    drawing: "Simplified drawing until photos are available.",
  },
}

export type ProductGallery2DProps = {
  hex: string
  label: string
  styleId: string
  materialId?: string
  photos?: ProductPhotos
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
  photos,
  locale = "fr",
  className,
}: ProductGallery2DProps) {
  const t = COPY[locale]
  const [angle, setAngle] = useState<ProductView>("front")
  // Un chemin saisi au backoffice peut ne mener à rien : le dessin reprend alors sa place.
  const [broken, setBroken] = useState<readonly string[]>([])
  const source = photos?.[angle]
  const photo = source && !broken.includes(source) ? source : undefined

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        aria-label={`${t.preview} ${t[angle]} — ${label}`}
        className="relative flex h-[min(52vh,360px)] w-full items-center justify-center overflow-hidden rounded-sm border border-border bg-muted/40 p-6"
        role="img"
      >
        {photo ? (
          <Image
            alt=""
            className="object-contain"
            fill
            onError={() => setBroken((previous) => [...previous, photo])}
            sizes="(min-width: 1024px) 50vw, 100vw"
            src={photo}
          />
        ) : (
          <TeeSilhouetteSvg
            angle={angle}
            className="max-h-64"
            hex={hex}
            materialId={materialId}
            styleId={styleId}
          />
        )}
      </div>
      <p className="text-xs text-muted-foreground">{photo ? t.photo : t.drawing}</p>

      <div className="flex gap-2">
        {PRODUCT_VIEWS.map((item) => {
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

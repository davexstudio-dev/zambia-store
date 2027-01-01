"use client"

import dynamic from "next/dynamic"
import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { ProductGallery2D } from "@/components/molecules/product-gallery-2d"
import {
  fallbackMessageForReason,
  probeBrowserThreeDCapability,
  type ThreeDCapability,
} from "@/lib/viewer-3d"
import type { ProductPhotos } from "@/modules/catalog/domain"

const COPY = {
  fr: {
    disclaimer: "Ce rendu est un modèle simplifié et non un scan du produit réel.",
    controls: "Glissez pour tourner, pincez ou utilisez la molette pour zoomer.",
    weight: "Grammage matière :",
    back: "Revenir à la vue 2D",
    activate: "Activer la vue 3D",
  },
  en: {
    disclaimer: "This is a simplified model, not a scan of the real product.",
    controls: "Drag to turn, pinch or scroll to zoom.",
    weight: "Fabric weight:",
    back: "Back to the 2D view",
    activate: "Turn on the 3D view",
  },
}

const LazyProductViewer3DCanvas = dynamic(() => import("./product-viewer-3d-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[min(52vh,360px)] w-full items-center justify-center rounded-sm border border-border bg-muted/40 text-sm text-muted-foreground">
      <span aria-hidden="true">3D…</span>
    </div>
  ),
})

export type ProductViewerToggleProps = {
  hex: string
  label: string
  styleId: string
  materialId: string
  /** Grammage de la matière choisie, en g/m². */
  gsm?: number | null
  photos?: ProductPhotos
  /** Permet aux tests d'injecter un résultat de détection WebGL / saveData / reducedMotion. */
  capability?: ThreeDCapability
  locale?: "fr" | "en"
}

/**
 * Affiche la galerie 2D par défaut (0 octet de Three.js au chargement initial).
 * Ne charge le chunk 3D qu'au clic sur « Activer la vue 3D », avec repli 2D explicite.
 */
export function ProductViewerToggle({
  hex,
  label,
  styleId,
  materialId,
  gsm = null,
  photos,
  capability,
  locale = "fr",
}: ProductViewerToggleProps) {
  const t = COPY[locale]
  const [active3D, setActive3D] = useState(false)
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null)
  const [resolvedCapability, setResolvedCapability] = useState<ThreeDCapability | null>(
    capability ?? null,
  )

  const materialWeight = gsm ? `${gsm} g/m²` : "—"

  function handleActivate() {
    const probed = capability ?? probeBrowserThreeDCapability()
    setResolvedCapability(probed)
    if (!probed.supported) {
      setActive3D(false)
      setFallbackMessage(fallbackMessageForReason(probed.reason ?? "no_webgl", locale))
      return
    }
    setFallbackMessage(null)
    setActive3D(true)
  }

  return (
    <div className="flex flex-col gap-3">
      {active3D && resolvedCapability?.supported ? (
        <>
          <LazyProductViewer3DCanvas
            hex={hex}
            gsm={gsm}
            locale={locale}
            reducedMotion={resolvedCapability.reducedMotion}
            styleId={styleId}
          />
          <p className="text-xs text-muted-foreground">
            {t.disclaimer} {t.controls}
          </p>
        </>
      ) : (
        <ProductGallery2D
          hex={hex}
          label={label}
          locale={locale}
          materialId={materialId}
          photos={photos}
          styleId={styleId}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {t.weight} {materialWeight}
        </span>

        {active3D ? (
          <Button
            className="min-h-11"
            onClick={() => setActive3D(false)}
            size="sm"
            type="button"
            variant="outline"
          >
            {t.back}
          </Button>
        ) : (
          <Button
            className="min-h-11"
            onClick={handleActivate}
            size="sm"
            type="button"
            variant="outline"
          >
            {t.activate}
          </Button>
        )}
      </div>

      {fallbackMessage && (
        <p className="text-xs text-muted-foreground" role="status">
          {fallbackMessage}
        </p>
      )}
    </div>
  )
}

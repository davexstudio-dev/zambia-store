"use client"

import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { generateProceduralDesigns } from "@/modules/studio/domain"

/**
 * Studio priorité 3 : fonctions SIMULÉES clairement identifiées.
 * Aucun appel vers un réseau social ou service externe de génération vidéo.
 */
export function StudioSimulatedPanel() {
  const [seed, setSeed] = useState("ZAMBIA")
  const [favorites, setFavorites] = useState<string[]>([])
  const designs = generateProceduralDesigns(seed)

  function toggleFavorite(id: string) {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <div className="space-y-6">
      <div className="rounded-sm border border-border bg-muted/40 p-4">
        <div className="flex items-center gap-2">
          <TransparencyBadge mode="simulated" />
          <h2 className="text-base font-semibold">Atelier créatif simulé</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Les motifs procéduraux, l&apos;aperçu de publication sociale et la conversion photo vers
          vidéo sont simulés localement et ne sont connectés à aucun service externe.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Designs POD procéduraux</CardTitle>
          <CardDescription>
            Saisissez un mot-clé pour générer trois variantes géométriques (favoris locaux).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            aria-label="Mot-clé du motif"
            className="min-h-11 max-w-xs text-base"
            onChange={(e) => setSeed(e.target.value)}
            value={seed}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            {designs.map((design) => {
              const isFav = favorites.includes(design.id)
              return (
                <div className="rounded-sm border border-border p-3" key={design.id}>
                  <p className="font-medium text-sm">{design.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Motif : {design.pattern} ({design.angle}°)
                  </p>
                  <Button
                    aria-pressed={isFav}
                    className="mt-3 min-h-11 w-full"
                    onClick={() => toggleFavorite(design.id)}
                    size="sm"
                    type="button"
                    variant={isFav ? "default" : "outline"}
                  >
                    {isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
                  </Button>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Publication sociale programmée</CardTitle>
              <TransparencyBadge mode="simulated" />
            </div>
            <CardDescription>
              Aperçu local uniquement — aucune publication réelle n&apos;est envoyée aux réseaux.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Photo vers vidéo</CardTitle>
              <TransparencyBadge mode="simulated" />
            </div>
            <CardDescription>Fonction non connectée à un moteur vidéo externe.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  )
}

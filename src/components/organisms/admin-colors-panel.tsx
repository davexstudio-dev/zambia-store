"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { ColorSwatch } from "@/components/atoms/color-swatch"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { loadErrorMessage } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"
import type { AdminColor, ColorLabelStatus } from "@/modules/colors/domain"

const LABEL_STATUS: Record<ColorLabelStatus, string> = {
  proposee: "Proposée",
  validee: "Validée",
  retiree: "Retirée",
}

export function AdminColorsPanel() {
  const [hex, setHex] = useState("")
  const [labelFr, setLabelFr] = useState("")
  const [labelEn, setLabelEn] = useState("")
  const [actionError, setError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const list = useQuery(orpc.colors.adminList.queryOptions())
  const colors: AdminColor[] = list.data ?? []
  const loading = list.isPending
  const error = actionError ?? loadErrorMessage(list.error, "les couleurs", "des couleurs")
  // The public colours change too: invalidate the whole domain.
  const loadColors = () => queryClient.invalidateQueries({ queryKey: orpc.colors.key() })
  const create = useMutation(orpc.colors.adminCreate.mutationOptions())
  const setStatus = useMutation(orpc.colors.adminSetLabelStatus.mutationOptions())
  const rename = useMutation(orpc.colors.adminUpdateLabel.mutationOptions())

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    try {
      await create.mutateAsync({
        hex,
        labels: { fr: labelFr.trim() || undefined, en: labelEn.trim() || undefined },
      })
      setLabelFr("")
      setLabelEn("")
      await loadColors()
    } catch {
      setError("Création refusée. Vérifiez le code hexadécimal (#RRGGBB) et votre session.")
    }
  }

  async function handleSetStatus(colorId: string, locale: "fr" | "en", status: ColorLabelStatus) {
    setError(null)
    try {
      await setStatus.mutateAsync({ colorId, locale, status })
      await loadColors()
    } catch {
      setError("Impossible de mettre à jour le statut de l'appellation.")
    }
  }

  async function handleRename(colorId: string, locale: "fr" | "en", label: string) {
    setError(null)
    try {
      await rename.mutateAsync({ colorId, locale, label })
      await loadColors()
    } catch {
      setError("Impossible de modifier l'appellation.")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Nouvelle couleur</CardTitle>
          <CardDescription>
            Les appellations créées ou modifiées sont placées « en validation » avant publication.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-3" onSubmit={handleCreate}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="color-hex">Teinte technique</Label>
              <Input
                className="min-h-11 text-base"
                id="color-hex"
                onChange={(e) => setHex(e.target.value)}
                pattern="^#[0-9a-fA-F]{6}$"
                placeholder="Ex. #RRGGBB"
                required
                value={hex}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="color-fr">Appellation (FR)</Label>
              <Input
                className="min-h-11 text-base"
                id="color-fr"
                onChange={(e) => setLabelFr(e.target.value)}
                placeholder="Ex. Rouge turc"
                value={labelFr}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="color-en">Appellation (EN)</Label>
              <Input
                className="min-h-11 text-base"
                id="color-en"
                onChange={(e) => setLabelEn(e.target.value)}
                placeholder="Ex. Turkish red"
                value={labelEn}
              />
            </div>
            <div className="sm:col-span-3">
              <Button className="min-h-11" type="submit">
                Ajouter la couleur
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : colors.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune couleur enregistrée.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {colors.map((color) => (
            <Card key={color.id}>
              <CardHeader className="flex flex-row items-center gap-3">
                <ColorSwatch hex={color.hex} label={color.hex} size="lg" />
                <div>
                  <CardTitle className="font-mono text-base">{color.hex}</CardTitle>
                  <CardDescription>
                    {color.history.length} entrée(s) d&apos;historique
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {color.labels.map((item) => (
                  <div
                    className="flex flex-col gap-2 rounded-sm border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                    key={item.locale}
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {item.locale.toUpperCase()} — {item.label}
                      </p>
                      <Badge className="mt-1" variant="secondary">
                        {LABEL_STATUS[item.status]}
                      </Badge>
                      <form
                        className="mt-2 flex flex-wrap gap-2"
                        onSubmit={(event) => {
                          event.preventDefault()
                          const label = String(
                            new FormData(event.currentTarget).get("label"),
                          ).trim()
                          if (label) void handleRename(color.id, item.locale, label)
                        }}
                      >
                        <Input
                          aria-label={`Nouvelle appellation ${item.locale.toUpperCase()} pour ${color.hex}`}
                          className="min-h-11 max-w-48 text-base"
                          defaultValue={item.label}
                          key={item.label}
                          maxLength={80}
                          name="label"
                        />
                        <Button className="min-h-11" size="sm" type="submit" variant="outline">
                          Renommer
                        </Button>
                      </form>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        className="min-h-11"
                        onClick={() => void handleSetStatus(color.id, item.locale, "validee")}
                        size="sm"
                        type="button"
                      >
                        Valider
                      </Button>
                      <Button
                        className="min-h-11"
                        onClick={() => void handleSetStatus(color.id, item.locale, "retiree")}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        Retirer
                      </Button>
                    </div>
                  </div>
                ))}
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
                    Historique
                  </summary>
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {color.history.map((entry) => (
                      <li key={entry.id}>
                        {new Date(entry.createdAt).toLocaleString("fr-FR")} ·{" "}
                        {entry.locale.toUpperCase()} · {entry.label} · {LABEL_STATUS[entry.status]}{" "}
                        · {entry.actorEmail}
                      </li>
                    ))}
                  </ul>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

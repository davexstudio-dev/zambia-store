"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { orpc } from "@/lib/query/orpc"
import { type BusinessSettings, DEFAULT_SETTINGS } from "@/modules/settings/domain"

export function AdminSettingsPanel() {
  const queryClient = useQueryClient()
  const settings = useQuery(orpc.settings.adminGet.queryOptions())
  const update = useMutation(orpc.settings.adminUpdate.mutationOptions())
  // What is being typed, until saved; otherwise what the server holds.
  const [draft, setDraft] = useState<BusinessSettings | null>(null)
  const values = draft ?? settings.data ?? DEFAULT_SETTINGS
  const setValues = (change: (prev: BusinessSettings) => BusinessSettings) =>
    setDraft((prev) => change(prev ?? settings.data ?? DEFAULT_SETTINGS))
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function save(key: keyof BusinessSettings, value: number) {
    setError(null)
    setMessage(null)
    try {
      const saved = await update.mutateAsync({ key, value })
      queryClient.setQueryData(orpc.settings.adminGet.queryKey(), saved)
      setDraft(null)
      setMessage("Paramètre enregistré.")
    } catch {
      setError("Valeur hors limites ou session requise.")
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Délai d&apos;annulation</CardTitle>
          <CardDescription>1 à 90 jours (défaut : 7). Aucun secret ici.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Label htmlFor="cancel-days">Jours avant expiration</Label>
          <Input
            className="min-h-11 text-base tabular-nums"
            id="cancel-days"
            max={90}
            min={1}
            onChange={(e) =>
              setValues((prev) => ({
                ...prev,
                order_cancel_days: Number.parseInt(e.target.value, 10) || 1,
              }))
            }
            type="number"
            value={values.order_cancel_days}
          />
          <Button
            className="min-h-11 w-fit"
            onClick={() => void save("order_cancel_days", values.order_cancel_days)}
            type="button"
          >
            Enregistrer
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Délai d&apos;anonymisation</CardTitle>
          <CardDescription>30 à 365 jours (défaut : 90). Aucun secret ici.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Label htmlFor="anon-days">Jours après annulation</Label>
          <Input
            className="min-h-11 text-base tabular-nums"
            id="anon-days"
            max={365}
            min={30}
            onChange={(e) =>
              setValues((prev) => ({
                ...prev,
                order_anonymize_days: Number.parseInt(e.target.value, 10) || 30,
              }))
            }
            type="number"
            value={values.order_anonymize_days}
          />
          <Button
            className="min-h-11 w-fit"
            onClick={() => void save("order_anonymize_days", values.order_anonymize_days)}
            type="button"
          >
            Enregistrer
          </Button>
        </CardContent>
      </Card>

      {message && <p className="text-sm font-medium text-accent-ink">{message}</p>}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

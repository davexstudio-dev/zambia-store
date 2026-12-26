"use client"

import { useCallback, useEffect, useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { type BusinessSettings, DEFAULT_SETTINGS } from "@/modules/settings/domain"

export function AdminSettingsPanel() {
  const [values, setValues] = useState<BusinessSettings>(DEFAULT_SETTINGS)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadSettings = useCallback(async () => {
    const response = await fetch("/rpc/settings/adminGet", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: undefined }),
    })
    if (!response.ok) return
    const body = (await response.json()) as { json?: BusinessSettings }
    if (body.json) setValues(body.json)
  }, [])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  async function save(key: keyof BusinessSettings, value: number) {
    setError(null)
    setMessage(null)
    const response = await fetch("/rpc/settings/adminUpdate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { key, value } }),
    })
    if (!response.ok) {
      setError("Valeur hors limites ou session requise.")
      return
    }
    const body = (await response.json()) as { json?: BusinessSettings }
    if (body.json) setValues(body.json)
    setMessage("Paramètre enregistré.")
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

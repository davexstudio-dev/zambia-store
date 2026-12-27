"use client"

import { useCallback, useEffect, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { EMAIL_EVENT_LABELS, EMAIL_STATUS_LABELS } from "@/components/molecules/admin-labels"
import { rpc } from "@/lib/rpc-client"
import type { EmailDeliveryItem } from "@/modules/emails/domain"

export function AdminEmailsPanel() {
  const [mode, setMode] = useState<"sandbox" | "live">("sandbox")
  const [deliveries, setDeliveries] = useState<EmailDeliveryItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadEmails = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [modeRes, listRes] = await Promise.all([
        fetch("/rpc/emails/adminMode", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ json: undefined }),
        }),
        fetch("/rpc/emails/adminList", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ json: undefined }),
        }),
      ])
      if (!modeRes.ok || !listRes.ok) {
        setError("Impossible de charger les livraisons e-mail (session ou base non configurée).")
        return
      }
      const modeBody = (await modeRes.json()) as { json?: { mode: "sandbox" | "live" } }
      const listBody = (await listRes.json()) as { json?: EmailDeliveryItem[] }
      if (modeBody.json) setMode(modeBody.json.mode)
      setDeliveries(listBody.json ?? [])
    } catch {
      setError("Erreur réseau lors du chargement des e-mails.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadEmails()
  }, [loadEmails])

  async function retry(id: string) {
    setError(null)
    try {
      await rpc.emails.adminRetry({ id })
      await loadEmails()
    } catch {
      setError("Impossible de relancer cet envoi.")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Mode d&apos;envoi actif</CardTitle>
            <CardDescription>
              {mode === "sandbox"
                ? "Sandbox : seuls les messages à l'administrateur sont envoyés (domaine non vérifié)."
                : "Live : les messages clientes et administrateur sont envoyés via Resend."}
            </CardDescription>
          </div>
          <Badge variant="secondary">{mode.toUpperCase()}</Badge>
        </CardHeader>
      </Card>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : deliveries.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune livraison enregistrée.</p>
      ) : (
        deliveries.map((item) => (
          <Card key={item.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="font-mono text-sm">
                  {EMAIL_EVENT_LABELS[item.event]} ({item.orderNumber ?? "—"})
                </CardTitle>
                <CardDescription>
                  {item.recipientMasked} · {item.locale.toUpperCase()}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{EMAIL_STATUS_LABELS[item.status]}</Badge>
                {item.status !== "envoye" && (
                  <Button
                    aria-label={`Relancer : ${EMAIL_EVENT_LABELS[item.event]} ${item.orderNumber ?? ""}`}
                    className="min-h-11"
                    onClick={() => void retry(item.id)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Relancer
                  </Button>
                )}
              </div>
            </CardHeader>
            {item.lastError && (
              <CardContent>
                <p className="text-xs text-destructive">{item.lastError}</p>
              </CardContent>
            )}
          </Card>
        ))
      )}
    </div>
  )
}

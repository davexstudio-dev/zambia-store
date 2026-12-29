"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { EMAIL_EVENT_LABELS, EMAIL_STATUS_LABELS } from "@/components/molecules/admin-labels"
import { loadErrorMessage } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"
import type { EmailDeliveryItem } from "@/modules/emails/domain"

export function AdminEmailsPanel() {
  const [actionError, setError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const modeQuery = useQuery(orpc.emails.adminMode.queryOptions())
  const list = useQuery(orpc.emails.adminList.queryOptions())
  const mode = modeQuery.data?.mode ?? "sandbox"
  const deliveries: EmailDeliveryItem[] = list.data ?? []
  const loading = list.isPending
  const error =
    actionError ??
    loadErrorMessage(modeQuery.error ?? list.error, "les livraisons e-mail", "des e-mails")
  const loadEmails = () => queryClient.invalidateQueries({ queryKey: orpc.emails.key() })
  const requeue = useMutation(orpc.emails.adminRetry.mutationOptions())

  async function retry(id: string) {
    setError(null)
    try {
      await requeue.mutateAsync({ id })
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

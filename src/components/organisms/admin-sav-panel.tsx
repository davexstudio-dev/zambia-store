"use client"

import { useCallback, useEffect, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Textarea } from "@/components/atoms/textarea"
import { SAV_STATUS_LABELS } from "@/components/molecules/admin-labels"
import { canTransitionSavStatus, type SavStatus, type SavThread } from "@/modules/sav/domain"

export function AdminSavPanel() {
  const [threads, setThreads] = useState<SavThread[]>([])
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadThreads = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/rpc/sav/adminList", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: undefined }),
      })
      if (!response.ok) {
        setError("Impossible de charger les demandes SAV (session ou base non configurée).")
        return
      }
      const data = (await response.json()) as { json?: SavThread[] }
      setThreads(data.json ?? [])
    } catch {
      setError("Erreur réseau lors du chargement des demandes SAV.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadThreads()
  }, [loadThreads])

  async function handleReply(id: string) {
    const body = drafts[id]?.trim()
    if (!body) return
    setError(null)
    const response = await fetch("/rpc/sav/adminReply", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { id, body } }),
    })
    if (!response.ok) {
      setError("Impossible d'envoyer la réponse.")
      return
    }
    setDrafts((prev) => ({ ...prev, [id]: "" }))
    await loadThreads()
  }

  async function handleTransition(id: string, status: SavStatus) {
    setError(null)
    const response = await fetch("/rpc/sav/adminTransition", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { id, status } }),
    })
    if (!response.ok) {
      setError("Transition d'état refusée.")
      return
    }
    await loadThreads()
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : threads.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune demande SAV enregistrée.</p>
      ) : (
        threads.map((thread) => (
          <Card key={thread.id}>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  {thread.savNumber} — {thread.subject}
                </CardTitle>
                <CardDescription>
                  {thread.orderNumber
                    ? `Commande ${thread.orderNumber}`
                    : "Sans numéro de commande"}
                </CardDescription>
              </div>
              <Badge variant="secondary">{SAV_STATUS_LABELS[thread.status]}</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                {thread.messages.map((msg) => (
                  <div className="rounded-sm border border-border p-3 text-sm" key={msg.id}>
                    <p className="text-xs font-semibold text-muted-foreground">
                      {msg.authorRole === "admin" ? "Administration" : "Cliente"}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">{msg.body}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                <Textarea
                  aria-label={`Réponse à la demande ${thread.savNumber}`}
                  className="text-base"
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [thread.id]: e.target.value }))}
                  placeholder="Répondre à la cliente…"
                  value={drafts[thread.id] ?? ""}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="min-h-11"
                    onClick={() => void handleReply(thread.id)}
                    type="button"
                  >
                    Envoyer la réponse
                  </Button>
                  {canTransitionSavStatus(thread.status, "en_cours") && (
                    <Button
                      className="min-h-11"
                      onClick={() => void handleTransition(thread.id, "en_cours")}
                      type="button"
                      variant="outline"
                    >
                      Passer en cours
                    </Button>
                  )}
                  {canTransitionSavStatus(thread.status, "resolue") && (
                    <Button
                      className="min-h-11"
                      onClick={() => void handleTransition(thread.id, "resolue")}
                      type="button"
                      variant="outline"
                    >
                      Marquer résolue
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}

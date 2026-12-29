"use client"

import { useCallback, useEffect, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import type { JobItem } from "@/modules/jobs/domain"

export function AdminJobsPanel() {
  const [jobs, setJobs] = useState<JobItem[]>([])
  const [filter, setFilter] = useState<string>("all")
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadJobs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/rpc/jobs/adminList", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: undefined }),
      })
      if (!response.ok) {
        setError("Impossible de charger les tâches (session ou base non configurée).")
        return
      }
      const data = (await response.json()) as { json?: JobItem[] }
      setJobs(data.json ?? [])
    } catch {
      setError("Erreur réseau lors du chargement des tâches.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadJobs()
  }, [loadJobs])

  async function handleRunNow() {
    setError(null)
    setSummary(null)
    const response = await fetch("/rpc/jobs/adminRunNow", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: undefined }),
    })
    if (!response.ok) {
      setError("Impossible d'exécuter la file de tâches.")
      return
    }
    const body = (await response.json()) as {
      json?: { processed: number; succeeded: number; failed: number; abandoned: number }
    }
    if (body.json) {
      setSummary(
        `Traitées : ${body.json.processed} (réussies : ${body.json.succeeded}, échouées : ${body.json.failed}, abandonnées : ${body.json.abandoned}).`,
      )
    }
    await loadJobs()
  }

  async function handleRetry(id: string) {
    setError(null)
    const response = await fetch("/rpc/jobs/adminRetry", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { id } }),
    })
    if (!response.ok) {
      setError("Impossible de relancer cette tâche.")
      return
    }
    await loadJobs()
  }

  const visible = filter === "all" ? jobs : jobs.filter((j) => j.status === filter)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {["all", "en_attente", "echouee", "abandonnee", "reussie"].map((status) => (
            <Button
              aria-pressed={filter === status}
              className="min-h-11"
              key={status}
              onClick={() => setFilter(status)}
              size="sm"
              type="button"
              variant={filter === status ? "selected" : "outline"}
            >
              {status === "all" ? "Toutes" : status}
            </Button>
          ))}
        </div>
        <Button
          className="min-h-11 bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => void handleRunNow()}
          type="button"
        >
          Traiter maintenant
        </Button>
      </div>

      {summary && <p className="text-sm font-medium text-accent-ink">{summary}</p>}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune tâche pour ce filtre.</p>
      ) : (
        visible.map((job) => (
          <Card key={job.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="font-mono text-sm">{job.type}</CardTitle>
                <CardDescription>
                  Tentatives : {job.attempts}/{job.maxAttempts} · Clé : {job.idempotencyKey}
                </CardDescription>
              </div>
              <Badge variant="secondary">{job.status}</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {job.lastError && <p className="text-xs text-destructive">{job.lastError}</p>}
              {(job.status === "abandonnee" || job.status === "echouee") && (
                <Button
                  className="min-h-11 w-fit"
                  onClick={() => void handleRetry(job.id)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Relancer
                </Button>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}

"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { loadErrorMessage } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"
import type { JobItem } from "@/modules/jobs/domain"

export function AdminJobsPanel() {
  const [filter, setFilter] = useState<string>("all")
  const [actionError, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const list = useQuery(orpc.jobs.adminList.queryOptions())
  const jobs: JobItem[] = list.data ?? []
  const loading = list.isPending
  const error = actionError ?? loadErrorMessage(list.error, "les tâches", "des tâches")
  // Running the queue sends e-mails and publishes posts: refresh those screens too.
  const loadJobs = () =>
    Promise.all(
      [orpc.jobs.key(), orpc.emails.key(), orpc.social.key()].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
  const runNow = useMutation(orpc.jobs.adminRunNow.mutationOptions())
  const retryJob = useMutation(orpc.jobs.adminRetry.mutationOptions())

  async function handleRunNow() {
    setError(null)
    setSummary(null)
    try {
      const run = await runNow.mutateAsync(undefined)
      setSummary(
        `Traitées : ${run.processed} (réussies : ${run.succeeded}, échouées : ${run.failed}, abandonnées : ${run.abandoned}).`,
      )
      await loadJobs()
    } catch {
      setError("Impossible d'exécuter la file de tâches.")
    }
  }

  async function handleRetry(id: string) {
    setError(null)
    try {
      await retryJob.mutateAsync({ id })
      await loadJobs()
    } catch {
      setError("Impossible de relancer cette tâche.")
    }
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

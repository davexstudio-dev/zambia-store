"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { orpc } from "@/lib/query/orpc"
import type { SocialPost } from "@/modules/social/domain"

export function AdminSocialPanel() {
  const [message, setMessage] = useState("")
  const [when, setWhen] = useState("")
  const [actionError, setError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const list = useQuery(orpc.social.adminList.queryOptions())
  const posts: SocialPost[] = list.data ?? []
  const error = actionError ?? (list.isError ? "Impossible de charger les publications." : null)
  const load = () => queryClient.invalidateQueries({ queryKey: orpc.social.adminList.key() })
  const plan = useMutation(orpc.social.adminSchedule.mutationOptions())

  async function schedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    try {
      await plan.mutateAsync({ message, scheduledAt: new Date(when).toISOString() })
      setMessage("")
      await load()
    } catch {
      setError("Programmation refusée. Vérifiez le texte et la date.")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-2">
        <TransparencyBadge mode="simulated" />
        <p className="text-sm text-muted-foreground">
          Aucun réseau social n&apos;est contacté : rien n&apos;est envoyé ni publié en dehors de
          ce site.
        </p>
      </div>
      <form className="flex max-w-lg flex-col gap-3" onSubmit={schedule}>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="social-message">Texte de la publication</Label>
          <Textarea
            className="text-base"
            id="social-message"
            maxLength={500}
            onChange={(event) => setMessage(event.target.value)}
            required
            value={message}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="social-when">Date de publication (simulée)</Label>
          <Input
            className="min-h-11 text-base"
            id="social-when"
            onChange={(event) => setWhen(event.target.value)}
            required
            type="datetime-local"
            value={when}
          />
        </div>
        {message && (
          <figure className="rounded-sm border border-border p-4">
            <figcaption className="text-xs font-bold">Aperçu — ZAMBIA STORE</figcaption>
            <p className="mt-2 whitespace-pre-wrap text-sm">{message}</p>
          </figure>
        )}
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <Button className="min-h-11 w-fit" type="submit">
          Programmer (simulé)
        </Button>
      </form>
      {posts.map((post) => (
        <Card key={post.id}>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm">
              {new Date(post.scheduledAt).toLocaleString("fr-FR")}
            </CardTitle>
            <Badge variant="secondary">
              {post.status === "planifiee" ? "Planifiée" : "Publiée (simulée)"}
            </Badge>
          </CardHeader>
          <CardContent className="whitespace-pre-wrap text-sm">{post.message}</CardContent>
        </Card>
      ))}
    </div>
  )
}

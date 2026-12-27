"use client"

import { useCallback, useEffect, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { rpc } from "@/lib/rpc-client"
import type { SocialPost } from "@/modules/social/domain"

export function AdminSocialPanel() {
  const [posts, setPosts] = useState<SocialPost[]>([])
  const [message, setMessage] = useState("")
  const [when, setWhen] = useState("")
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setPosts(await rpc.social.adminList())
    } catch {
      setError("Impossible de charger les publications.")
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function schedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    try {
      await rpc.social.adminSchedule({ message, scheduledAt: new Date(when).toISOString() })
      setMessage("")
      await load()
    } catch {
      setError("Programmation refusée. Vérifiez le texte et la date.")
    }
  }

  return (
    <div className="flex flex-col gap-4">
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

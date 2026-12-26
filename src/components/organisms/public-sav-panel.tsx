"use client"

import { useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { readBadRequestFieldMap } from "@/lib/orpc-errors"
import type { SavThread } from "@/modules/sav/domain"

export function PublicSavPanel() {
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [orderNumber, setOrderNumber] = useState("")
  const [email, setEmail] = useState("")
  const [created, setCreated] = useState<{ savNumber: string; trackingCode: string } | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({})

  const [lookupNumber, setLookupNumber] = useState("")
  const [lookupCode, setLookupCode] = useState("")
  const [thread, setThread] = useState<SavThread | null>(null)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState("")

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCreateError(null)
    setCreateFieldErrors({})

    const response = await fetch("/rpc/sav/create", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        json: {
          subject,
          message,
          orderNumber: orderNumber.trim() || undefined,
          email: email.trim() || undefined,
        },
      }),
    })

    const body = (await response.json().catch(() => null)) as {
      json?: { savNumber?: string; trackingCode?: string; code?: string }
    } | null

    if (!response.ok || !body?.json?.savNumber || !body.json.trackingCode) {
      const mapped = readBadRequestFieldMap(body?.json)
      if (Object.keys(mapped).length > 0) {
        setCreateFieldErrors(mapped)
        return
      }
      setCreateError("Impossible d'enregistrer votre demande pour le moment.")
      return
    }

    setCreated({ savNumber: body.json.savNumber, trackingCode: body.json.trackingCode })
    setLookupNumber(body.json.savNumber)
    setLookupCode(body.json.trackingCode)
    setSubject("")
    setMessage("")
  }

  async function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLookupError(null)
    setThread(null)

    const response = await fetch("/rpc/sav/lookup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        json: { savNumber: lookupNumber, trackingCode: lookupCode },
      }),
    })

    if (!response.ok) {
      setLookupError("Numéro de demande ou code de suivi SAV invalide.")
      return
    }

    const body = (await response.json()) as { json?: SavThread }
    setThread(body.json ?? null)
  }

  async function handleReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!replyBody.trim()) return
    const response = await fetch("/rpc/sav/reply", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        json: { savNumber: lookupNumber, trackingCode: lookupCode, body: replyBody },
      }),
    })
    if (!response.ok) {
      setLookupError("Impossible d'envoyer votre réponse.")
      return
    }
    const body = (await response.json()) as { json?: SavThread }
    setThread(body.json ?? null)
    setReplyBody("")
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Ouvrir une demande SAV</CardTitle>
          <CardDescription>
            Conservez le numéro et le code secret remis après l&apos;envoi pour suivre les réponses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={handleCreate} noValidate>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sav-subject">Objet</Label>
              <Input
                className="min-h-11 text-base"
                id="sav-subject"
                onChange={(e) => setSubject(e.target.value)}
                required
                value={subject}
              />
              {createFieldErrors.subject && (
                <p className="text-xs text-destructive" role="alert">
                  {createFieldErrors.subject}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sav-order">Numéro de commande (facultatif)</Label>
              <Input
                className="min-h-11 text-base"
                id="sav-order"
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="ZB-2026-0001"
                value={orderNumber}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sav-email">E-mail (facultatif)</Label>
              <Input
                className="min-h-11 text-base"
                id="sav-email"
                inputMode="email"
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                value={email}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sav-message">Message</Label>
              <Textarea
                className="text-base"
                id="sav-message"
                onChange={(e) => setMessage(e.target.value)}
                required
                value={message}
              />
              {createFieldErrors.message && (
                <p className="text-xs text-destructive" role="alert">
                  {createFieldErrors.message}
                </p>
              )}
            </div>
            {createError && (
              <p className="text-sm text-destructive" role="alert">
                {createError}
              </p>
            )}
            <Button className="min-h-11" type="submit">
              Envoyer la demande
            </Button>
          </form>

          {created && (
            <div className="mt-4 rounded-sm border border-accent-ink bg-muted p-4 text-sm">
              <p className="font-semibold">Demande enregistrée : {created.savNumber}</p>
              <p className="mt-1">
                Code de suivi SAV (secret, à conserver) :{" "}
                <strong className="font-mono">{created.trackingCode}</strong>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Suivre une demande SAV</CardTitle>
          <CardDescription>
            Saisissez votre numéro SAV et votre code secret pour consulter et répondre au fil.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form className="flex flex-col gap-4" onSubmit={handleLookup}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lookup-number">Numéro de demande</Label>
              <Input
                className="min-h-11 text-base"
                id="lookup-number"
                onChange={(e) => setLookupNumber(e.target.value)}
                placeholder="SAV-2026-0001"
                required
                value={lookupNumber}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lookup-code">Code de suivi SAV</Label>
              <Input
                className="min-h-11 text-base"
                id="lookup-code"
                onChange={(e) => setLookupCode(e.target.value)}
                required
                value={lookupCode}
              />
            </div>
            {lookupError && (
              <p className="text-sm text-destructive" role="alert">
                {lookupError}
              </p>
            )}
            <Button className="min-h-11" type="submit" variant="outline">
              Consulter le suivi
            </Button>
          </form>

          {thread && (
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{thread.subject}</p>
                <Badge variant="secondary">{thread.status}</Badge>
              </div>
              {thread.messages.map((msg) => (
                <div className="rounded-sm border border-border p-3 text-sm" key={msg.id}>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {msg.authorRole === "admin" ? "ZAMBIA STORE" : "Vous"}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{msg.body}</p>
                </div>
              ))}
              <form className="flex flex-col gap-2" onSubmit={handleReply}>
                <Textarea
                  className="text-base"
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Ajouter un message…"
                  value={replyBody}
                />
                <Button className="min-h-11" type="submit">
                  Répondre
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

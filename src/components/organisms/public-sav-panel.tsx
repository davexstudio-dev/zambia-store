"use client"

import { useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { ActionButton, type ActionButtonStatus } from "@/components/molecules/action-button"
import type { Locale } from "@/lib/i18n/config"
import { readBadRequestFieldMap } from "@/lib/orpc-errors"
import { rpc } from "@/lib/rpc-client"
import { cn } from "@/lib/utils"
import type { SavThread } from "@/modules/sav/domain"

const COPY = {
  fr: {
    openTitle: "Ouvrir une demande SAV",
    openHint: "Conservez le numéro et le code secret remis après l'envoi pour suivre les réponses.",
    subject: "Objet",
    order: "Numéro de commande (facultatif)",
    email: "E-mail (facultatif)",
    message: "Message",
    send: "Envoyer la demande",
    createError: "Impossible d'enregistrer votre demande pour le moment.",
    invalidField: "Vérifiez ce champ.",
    recorded: "Demande enregistrée :",
    codeLabel: "Code de suivi SAV (secret, à conserver) :",
    followTitle: "Suivre une demande SAV",
    followHint:
      "Saisissez votre numéro SAV et votre code secret pour consulter et répondre au fil.",
    number: "Numéro de demande",
    code: "Code de suivi SAV",
    view: "Consulter le suivi",
    lookupError: "Numéro de demande ou code de suivi SAV invalide.",
    you: "Vous",
    reply: "Votre réponse",
    answer: "Répondre",
    replyError: "Impossible d'envoyer votre réponse.",
    status: { ouverte: "Ouverte", en_cours: "En cours", resolue: "Résolue" },
  },
  en: {
    openTitle: "Open a support request",
    openHint: "Keep the number and secret code shown after sending to follow the answers.",
    subject: "Subject",
    order: "Order number (optional)",
    email: "Email (optional)",
    message: "Message",
    send: "Send the request",
    createError: "Your request could not be recorded right now.",
    invalidField: "Check this field.",
    recorded: "Request recorded:",
    codeLabel: "Support tracking code (secret, keep it):",
    followTitle: "Follow a support request",
    followHint: "Enter your request number and secret code to read and answer the thread.",
    number: "Request number",
    code: "Support tracking code",
    view: "View the request",
    lookupError: "Invalid request number or tracking code.",
    you: "You",
    reply: "Your answer",
    answer: "Reply",
    replyError: "Your answer could not be sent.",
    status: { ouverte: "Open", en_cours: "In progress", resolue: "Resolved" },
  },
} satisfies Record<Locale, unknown>

export function PublicSavPanel({
  locale,
  initialOrderNumber = "",
}: {
  locale: Locale
  initialOrderNumber?: string
}) {
  const t = COPY[locale]
  const [mobileTab, setMobileTab] = useState<"open" | "follow">("open")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber)
  const [email, setEmail] = useState("")
  const [created, setCreated] = useState<{ savNumber: string; trackingCode: string } | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({})

  const [lookupNumber, setLookupNumber] = useState("")
  const [lookupCode, setLookupCode] = useState("")
  const [thread, setThread] = useState<SavThread | null>(null)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState("")
  const [busy, setBusy] = useState(false)
  const [createStatus, setCreateStatus] = useState<ActionButtonStatus>("idle")
  const [lookupStatus, setLookupStatus] = useState<ActionButtonStatus>("idle")
  const [replyStatus, setReplyStatus] = useState<ActionButtonStatus>("idle")

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCreateError(null)
    setCreateFieldErrors({})
    setBusy(true)
    setCreateStatus("loading")
    try {
      const result = await rpc.sav.create({
        subject,
        message,
        orderNumber: orderNumber.trim() || undefined,
        email: email.trim() || undefined,
      })
      setCreated({ savNumber: result.savNumber, trackingCode: result.trackingCode })
      setLookupNumber(result.savNumber)
      setLookupCode(result.trackingCode)
      setSubject("")
      setMessage("")
      setCreateStatus("success")
      window.setTimeout(() => setCreateStatus("idle"), 1600)
    } catch (failure) {
      const fields = readBadRequestFieldMap(failure)
      if (Object.keys(fields).length > 0) setCreateFieldErrors(fields)
      else setCreateError(t.createError)
      setCreateStatus("error")
      window.setTimeout(() => setCreateStatus("idle"), 1800)
    } finally {
      setBusy(false)
    }
  }

  async function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLookupError(null)
    setThread(null)
    setLookupStatus("loading")
    try {
      setThread(await rpc.sav.lookup({ savNumber: lookupNumber, trackingCode: lookupCode }))
      setLookupStatus("success")
      window.setTimeout(() => setLookupStatus("idle"), 1200)
    } catch {
      setLookupError(t.lookupError)
      setLookupStatus("error")
      window.setTimeout(() => setLookupStatus("idle"), 1800)
    }
  }

  async function handleReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!replyBody.trim()) return
    setLookupError(null)
    setBusy(true)
    setReplyStatus("loading")
    try {
      setThread(
        await rpc.sav.reply({
          savNumber: lookupNumber,
          trackingCode: lookupCode,
          body: replyBody,
        }),
      )
      setReplyBody("")
      setReplyStatus("success")
      window.setTimeout(() => setReplyStatus("idle"), 1400)
    } catch {
      setLookupError(t.replyError)
      setReplyStatus("error")
      window.setTimeout(() => setReplyStatus("idle"), 1800)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 lg:hidden" role="tablist">
        <Button
          aria-selected={mobileTab === "open"}
          className="h-auto min-h-11 flex-1 py-2 text-xs whitespace-normal"
          onClick={() => setMobileTab("open")}
          role="tab"
          type="button"
          variant={mobileTab === "open" ? "default" : "outline"}
        >
          {locale === "en" ? "Open request" : "Ouvrir"}
        </Button>
        <Button
          aria-selected={mobileTab === "follow"}
          className="h-auto min-h-11 flex-1 py-2 text-xs whitespace-normal"
          onClick={() => setMobileTab("follow")}
          role="tab"
          type="button"
          variant={mobileTab === "follow" ? "default" : "outline"}
        >
          {locale === "en" ? "Follow request" : "Suivre"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          className={cn(
            "rounded-none border-2 border-foreground shadow-[4px_4px_0_0_var(--foreground)]",
            mobileTab !== "open" && "hidden lg:flex lg:flex-col",
          )}
        >
          <CardHeader>
            <CardTitle>{t.openTitle}</CardTitle>
            <CardDescription>{t.openHint}</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-4" onSubmit={handleCreate} noValidate>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sav-subject">{t.subject}</Label>
                <Input
                  className="min-h-11 text-base"
                  id="sav-subject"
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  value={subject}
                />
                {createFieldErrors.subject && (
                  <p className="text-xs text-destructive" role="alert">
                    {t.invalidField}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sav-order">{t.order}</Label>
                <Input
                  className="min-h-11 text-base"
                  id="sav-order"
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="ZB-2026-0001"
                  value={orderNumber}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sav-email">{t.email}</Label>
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
                <Label htmlFor="sav-message">{t.message}</Label>
                <Textarea
                  className="text-base"
                  id="sav-message"
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  value={message}
                />
                {createFieldErrors.message && (
                  <p className="text-xs text-destructive" role="alert">
                    {t.invalidField}
                  </p>
                )}
              </div>
              {createError && (
                <p className="text-sm text-destructive" role="alert">
                  {createError}
                </p>
              )}
              <ActionButton
                className="min-h-11 font-semibold"
                errorLabel={t.send}
                idleLabel={t.send}
                loadingLabel={locale === "en" ? "Sending…" : "Envoi…"}
                status={createStatus}
                successLabel={locale === "en" ? "Sent" : "Envoyée"}
                type="submit"
              />
            </form>

            {created && (
              <div className="mt-4 rounded-none border-2 border-foreground bg-muted p-4 text-sm">
                <p className="font-semibold">
                  {t.recorded} {created.savNumber}
                </p>
                <p className="mt-1">
                  {t.codeLabel} <strong className="font-mono">{created.trackingCode}</strong>
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card
          className={cn(
            "rounded-none border-2 border-foreground shadow-[4px_4px_0_0_var(--foreground)]",
            mobileTab !== "follow" && "hidden lg:flex lg:flex-col",
          )}
        >
          <CardHeader>
            <CardTitle>{t.followTitle}</CardTitle>
            <CardDescription>{t.followHint}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <form className="flex flex-col gap-4" onSubmit={handleLookup}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="lookup-number">{t.number}</Label>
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
                <Label htmlFor="lookup-code">{t.code}</Label>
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
              <ActionButton
                className="min-h-11 font-semibold"
                errorLabel={t.view}
                idleLabel={t.view}
                loadingLabel={locale === "en" ? "Searching…" : "Recherche…"}
                status={lookupStatus}
                successLabel={locale === "en" ? "Loaded" : "Trouvée"}
                type="submit"
                variant="outline"
              />
            </form>

            {thread && (
              <div className="flex flex-col gap-3 border-t border-border pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{thread.subject}</p>
                  <Badge className="rounded-none" variant="secondary">
                    {t.status[thread.status]}
                  </Badge>
                </div>
                {thread.messages.map((msg) => (
                  <div
                    className="rounded-none border border-border p-3 text-sm transition-colors duration-[var(--duration-quick)] hover:border-foreground"
                    key={msg.id}
                  >
                    <p className="text-xs font-semibold text-muted-foreground">
                      {msg.authorRole === "admin" ? "ZAMBIA STORE" : t.you}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">{msg.body}</p>
                  </div>
                ))}
                <form className="flex flex-col gap-2" onSubmit={handleReply}>
                  <Label htmlFor="sav-reply">{t.reply}</Label>
                  <Textarea
                    className="text-base"
                    id="sav-reply"
                    onChange={(e) => setReplyBody(e.target.value)}
                    value={replyBody}
                  />
                  <ActionButton
                    className="min-h-11 font-semibold"
                    disabled={busy}
                    errorLabel={t.answer}
                    idleLabel={t.answer}
                    loadingLabel={locale === "en" ? "Sending…" : "Envoi…"}
                    status={replyStatus}
                    successLabel={locale === "en" ? "Sent" : "Envoyé"}
                    type="submit"
                  />
                </form>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

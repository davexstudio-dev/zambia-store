"use client"

import { useMutation } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { ActionButton } from "@/components/molecules/action-button"
import { FieldError, FormField, FormTextarea } from "@/components/molecules/form-field"
import type { Locale } from "@/lib/i18n/config"
import { readBadRequestFieldMap, readErrorCode } from "@/lib/orpc-errors"
import { orpc } from "@/lib/query/orpc"
import { useActionStatus } from "@/lib/use-action-status"
import type { SavThread } from "@/modules/sav/domain"

const COPY = {
  fr: {
    heading: "Dites-nous ce qui ne va pas",
    lead: "Écrivez au service après-vente (SAV), ou reprenez une demande plus bas.",
    openHint: "Vous recevrez un numéro et un code secret pour suivre la réponse.",
    subject: "Objet",
    order: "Numéro de commande (facultatif)",
    email: "E-mail (facultatif)",
    message: "Message",
    send: "Envoyer la demande",
    sending: "Envoi…",
    sent: "Envoyée",
    createError: "Impossible d'enregistrer votre demande pour le moment.",
    fields: {
      subject: "Indiquez un objet de 2 à 120 caractères.",
      message: "Écrivez un message de 5 à 2 000 caractères.",
      orderNumber: "Vérifiez le numéro de commande.",
      email: "Vérifiez l'adresse e-mail.",
    },
    recorded: "Demande enregistrée. Conservez ce numéro et ce code secret.",
    followTitle: "Vous avez déjà un numéro de demande ?",
    number: "Numéro de demande",
    code: "Code de suivi SAV",
    view: "Consulter le suivi",
    searching: "Recherche…",
    found: "Trouvée",
    lookupError: "Numéro de demande ou code de suivi SAV invalide.",
    rateLimited: "Trop de tentatives. Patientez quelques minutes.",
    unreachable: "Service injoignable. Vérifiez votre connexion et réessayez.",
    state: "État",
    orderShort: "Commande",
    refresh: "Actualiser",
    refreshing: "Mise à jour…",
    refreshed: "À jour",
    another: "Ouvrir une autre demande",
    you: "Vous",
    reply: "Votre réponse",
    answer: "Répondre",
    emptyReply: "Écrivez votre réponse avant de l'envoyer.",
    replyError: "Impossible d'envoyer votre réponse.",
    status: { ouverte: "Ouverte", en_cours: "En cours", resolue: "Résolue" },
  },
  en: {
    heading: "Tell us what went wrong",
    lead: "Write to after-sales support, or pick up a request below.",
    openHint: "You will get a number and a secret code to follow the answer.",
    subject: "Subject",
    order: "Order number (optional)",
    email: "Email (optional)",
    message: "Message",
    send: "Send the request",
    sending: "Sending…",
    sent: "Sent",
    createError: "Your request could not be recorded right now.",
    fields: {
      subject: "Enter a subject of 2 to 120 characters.",
      message: "Write a message of 5 to 2,000 characters.",
      orderNumber: "Check the order number.",
      email: "Check the email address.",
    },
    recorded: "Request recorded. Keep this number and this secret code.",
    followTitle: "Already have a request number?",
    number: "Request number",
    code: "Support tracking code",
    view: "View the request",
    searching: "Searching…",
    found: "Found",
    lookupError: "Invalid request number or tracking code.",
    rateLimited: "Too many attempts. Wait a few minutes.",
    unreachable: "Service unreachable. Check your connection and try again.",
    state: "Status",
    orderShort: "Order",
    refresh: "Refresh",
    refreshing: "Updating…",
    refreshed: "Up to date",
    another: "Open another request",
    you: "You",
    reply: "Your answer",
    answer: "Reply",
    emptyReply: "Write your answer before sending it.",
    replyError: "Your answer could not be sent.",
    status: { ouverte: "Open", en_cours: "In progress", resolue: "Resolved" },
  },
} satisfies Record<Locale, unknown>

type SavKey = { savNumber: string; trackingCode: string }
type OpenedRequest = { key: SavKey; thread: SavThread; justCreated: boolean }

/** Le numéro et le code ne sont mis en cause que si le serveur les a refusés. */
function lookupMessage(failure: unknown, t: (typeof COPY)[Locale]) {
  const code = readErrorCode(failure)
  if (code === "RATE_LIMITED") return t.rateLimited
  return code === "UNAUTHORIZED" || code === "BAD_REQUEST" ? t.lookupError : t.unreachable
}

/** Même limite que le contrat `sav`. */
const MAX_MESSAGE = 2000

/** Marge intérieure et contour de focus communs à tous les champs du SAV. */
const FIELD =
  "px-4 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:ring-0"
const TEXT = `${FIELD} py-3 leading-relaxed`

function NewRequest({
  locale,
  initialOrderNumber,
  onOpen,
}: {
  locale: Locale
  initialOrderNumber: string
  onOpen: (request: OpenedRequest) => void
}) {
  const t = COPY[locale]
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber)
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const create = useActionStatus()
  const submit = useMutation(orpc.sav.create.mutationOptions())

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.locked) return
    setError(null)
    setFieldErrors({})
    create.set("loading")
    try {
      const result = await submit.mutateAsync({
        subject,
        message,
        orderNumber: orderNumber.trim() || undefined,
        email: email.trim() || undefined,
      })
      await create.succeed()
      // Le code secret n'est donné qu'une fois : il s'affiche sans dépendre d'une autre requête.
      const createdAt = new Date().toISOString()
      onOpen({
        key: { savNumber: result.savNumber, trackingCode: result.trackingCode },
        justCreated: true,
        thread: {
          id: result.id,
          savNumber: result.savNumber,
          subject,
          orderNumber: orderNumber.trim() || null,
          status: result.status,
          messages: [{ id: "created", authorRole: "client", body: message, createdAt }],
          createdAt,
          updatedAt: createdAt,
        },
      })
    } catch (failure) {
      const fields = readBadRequestFieldMap(failure)
      if (Object.keys(fields).length > 0) setFieldErrors(fields)
      else setError(readErrorCode(failure) === "RATE_LIMITED" ? t.rateLimited : t.createError)
      create.set("error")
    }
  }

  const fieldError = (name: keyof typeof t.fields) => (fieldErrors[name] ? t.fields[name] : null)

  return (
    <form className="grid gap-6 sm:grid-cols-2" noValidate onSubmit={handleCreate}>
      <FormTextarea
        className="sm:col-span-2"
        controlClassName={`${TEXT} min-h-44`}
        error={fieldError("message")}
        id="sav-message"
        label={t.message}
        maxLength={MAX_MESSAGE}
        onValueChange={setMessage}
        required
        value={message}
      />
      <FormField
        className="sm:col-span-2"
        controlClassName={FIELD}
        error={fieldError("subject")}
        id="sav-subject"
        label={t.subject}
        onValueChange={setSubject}
        required
        value={subject}
      />
      <FormField
        controlClassName={FIELD}
        error={fieldError("orderNumber")}
        id="sav-order"
        label={t.order}
        onValueChange={setOrderNumber}
        placeholder="ZB-2026-0001"
        value={orderNumber}
      />
      <FormField
        autoComplete="email"
        controlClassName={FIELD}
        error={fieldError("email")}
        id="sav-email"
        inputMode="email"
        label={t.email}
        onValueChange={setEmail}
        type="email"
        value={email}
      />
      <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 text-sm">
          {error ? <FieldError>{error}</FieldError> : t.openHint}
        </div>
        <ActionButton
          className="w-full sm:w-auto"
          errorLabel={t.send}
          idleLabel={t.send}
          loadingLabel={t.sending}
          size="touch"
          status={create.status}
          successLabel={t.sent}
          type="submit"
        />
      </div>
    </form>
  )
}

function FollowRequest({
  locale,
  initialKey,
  onOpen,
}: {
  locale: Locale
  initialKey: SavKey
  onOpen: (request: OpenedRequest) => void
}) {
  const t = COPY[locale]
  const [savNumber, setSavNumber] = useState(initialKey.savNumber)
  const [trackingCode, setTrackingCode] = useState(initialKey.trackingCode)
  const [error, setError] = useState<string | null>(null)
  const lookup = useActionStatus()
  const consult = useMutation(orpc.sav.lookup.mutationOptions())

  async function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (lookup.locked) return
    const key = { savNumber: savNumber.trim(), trackingCode: trackingCode.trim() }
    setError(null)
    lookup.set("loading")
    try {
      const thread = await consult.mutateAsync(key)
      await lookup.succeed()
      onOpen({ key, thread, justCreated: false })
    } catch (failure) {
      setError(lookupMessage(failure, t))
      lookup.set("error")
    }
  }

  return (
    <section className="space-y-6 border-t border-border pt-8">
      <h2 className="text-lg font-bold">{t.followTitle}</h2>
      <form
        className="grid gap-6 sm:grid-cols-2 md:grid-cols-[1fr_1fr_auto] md:items-end"
        onSubmit={handleLookup}
      >
        <FormField
          controlClassName={FIELD}
          id="lookup-number"
          label={t.number}
          onValueChange={setSavNumber}
          placeholder="SAV-2026-0001"
          required
          value={savNumber}
        />
        <FormField
          controlClassName={FIELD}
          id="lookup-code"
          label={t.code}
          onValueChange={setTrackingCode}
          required
          value={trackingCode}
        />
        <ActionButton
          errorLabel={t.view}
          idleLabel={t.view}
          loadingLabel={t.searching}
          size="touch"
          className="sm:col-span-2 md:col-span-1"
          status={lookup.status}
          successLabel={t.found}
          type="submit"
        />
        <div className="col-span-full empty:hidden">
          <FieldError>{error}</FieldError>
        </div>
      </form>
    </section>
  )
}

function RequestThread({
  locale,
  request,
  onUpdated,
  onRestart,
}: {
  locale: Locale
  request: OpenedRequest
  onUpdated: (thread: SavThread) => void
  onRestart: () => void
}) {
  const t = COPY[locale]
  const { key, thread } = request
  const [body, setBody] = useState("")
  const [replyError, setReplyError] = useState<string | null>(null)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const reply = useActionStatus()
  const refresh = useActionStatus()
  const reload = useMutation(orpc.sav.lookup.mutationOptions())
  const answer = useMutation(orpc.sav.reply.mutationOptions())

  async function handleRefresh() {
    if (refresh.locked) return
    setRefreshError(null)
    refresh.set("loading")
    try {
      onUpdated(await reload.mutateAsync(key))
      refresh.set("success")
    } catch (failure) {
      setRefreshError(lookupMessage(failure, t))
      refresh.set("error")
    }
  }

  async function handleReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (reply.locked) return
    setReplyError(null)
    if (!body.trim()) {
      setReplyError(t.emptyReply)
      reply.set("error")
      return
    }
    reply.set("loading")
    try {
      onUpdated(await answer.mutateAsync({ ...key, body }))
      setBody("")
      reply.set("success")
    } catch (failure) {
      setReplyError(readErrorCode(failure) === "RATE_LIMITED" ? t.rateLimited : t.replyError)
      reply.set("error")
    }
  }

  const facts = [
    { label: t.number, value: key.savNumber },
    { label: t.code, value: key.trackingCode },
    { label: t.state, value: t.status[thread.status] },
    ...(thread.orderNumber ? [{ label: t.orderShort, value: thread.orderNumber }] : []),
  ]

  return (
    <>
      <div className="space-y-4 border-y-2 border-foreground py-4">
        {request.justCreated && <output className="block text-base font-bold">{t.recorded}</output>}
        <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          {facts.map((fact) => (
            <div className="min-w-0" key={fact.label}>
              <dt className="text-muted-foreground">{fact.label}</dt>
              <dd className="text-base font-bold break-all tabular-nums">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <ActionButton
          errorLabel={t.refresh}
          idleLabel={t.refresh}
          loadingLabel={t.refreshing}
          onClick={() => void handleRefresh()}
          size="touch-sm"
          status={refresh.status}
          successLabel={t.refreshed}
          type="button"
          variant="outline"
        />
        <FieldError>{refreshError}</FieldError>
      </div>

      <ol className="divide-y divide-border border-b border-border">
        {thread.messages.map((message) => (
          <li className="space-y-1 py-4 first:pt-0" key={message.id}>
            <p className="text-sm">
              <span className="font-bold">
                {message.authorRole === "admin" ? "ZAMBIA STORE" : t.you}
              </span>{" "}
              <span className="text-muted-foreground tabular-nums">
                {new Date(message.createdAt).toLocaleDateString(locale)}
              </span>
            </p>
            <p className="max-w-prose text-base leading-relaxed break-words whitespace-pre-wrap">
              {message.body}
            </p>
          </li>
        ))}
      </ol>

      <form className="space-y-3" noValidate onSubmit={handleReply}>
        <FormTextarea
          controlClassName={TEXT}
          error={replyError}
          id="sav-reply"
          label={t.reply}
          maxLength={MAX_MESSAGE}
          onValueChange={setBody}
          value={body}
        />
        <ActionButton
          className="w-full sm:w-fit"
          errorLabel={t.answer}
          idleLabel={t.answer}
          loadingLabel={t.sending}
          size="touch"
          status={reply.status}
          successLabel={t.sent}
          type="submit"
        />
      </form>

      <Button className="-ml-4" onClick={onRestart} size="touch-sm" type="button" variant="ghost">
        {t.another}
      </Button>
    </>
  )
}

/** SAV « message d'abord » : on écrit tout de suite, le reste tient dans le même cadre. */
export function PublicSavPanel({
  locale,
  initialOrderNumber = "",
}: {
  locale: Locale
  initialOrderNumber?: string
}) {
  const t = COPY[locale]
  const [request, setRequest] = useState<OpenedRequest | null>(null)
  // Dernière demande ouverte : préremplit le formulaire de suivi au retour.
  const [lastKey, setLastKey] = useState<SavKey>({ savNumber: "", trackingCode: "" })
  const heading = useRef<HTMLHeadingElement>(null)
  const shown = useRef<string | undefined>(undefined)
  const savNumber = request?.key.savNumber

  // Les deux vues se remplacent : le focus suit pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (shown.current === savNumber) return
    shown.current = savNumber
    heading.current?.focus()
  }, [savNumber])

  function open(next: OpenedRequest) {
    setLastKey(next.key)
    setRequest(next)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="space-y-3">
        <h1
          className="text-3xl font-bold tracking-tight break-words text-balance outline-none sm:text-4xl"
          ref={heading}
          tabIndex={-1}
        >
          {request ? request.thread.subject : t.heading}
        </h1>
        {!request && <p className="text-base">{t.lead}</p>}
      </header>
      {request ? (
        <RequestThread
          locale={locale}
          onRestart={() => setRequest(null)}
          onUpdated={(thread) =>
            setRequest((current) =>
              current?.key.savNumber === thread.savNumber ? { ...current, thread } : current,
            )
          }
          request={request}
        />
      ) : (
        <>
          <NewRequest initialOrderNumber={initialOrderNumber} locale={locale} onOpen={open} />
          <FollowRequest initialKey={lastKey} locale={locale} onOpen={open} />
        </>
      )}
    </div>
  )
}

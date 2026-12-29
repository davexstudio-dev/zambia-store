"use client"

import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { ActionButton } from "@/components/molecules/action-button"
import { FieldError, FormField, FormTextarea } from "@/components/molecules/form-field"
import type { Locale } from "@/lib/i18n/config"
import { readBadRequestFieldMap } from "@/lib/orpc-errors"
import { rpc } from "@/lib/rpc-client"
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

/** Champs courts posés dans le cadre du message : la bordure est celle du cadre. */
const INLINE_FIELD = {
  className: "gap-0 px-4 pt-3 pb-1 transition-colors focus-within:bg-muted",
  controlClassName: "h-11 border-0 px-0 focus-visible:ring-0 aria-invalid:ring-0",
}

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

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.locked) return
    setError(null)
    setFieldErrors({})
    create.set("loading")
    try {
      const result = await rpc.sav.create({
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
      else setError(t.createError)
      create.set("error")
    }
  }

  const fieldError = (name: keyof typeof t.fields) => (fieldErrors[name] ? t.fields[name] : null)

  return (
    <form
      className="border border-input transition-colors focus-within:border-foreground"
      noValidate
      onSubmit={handleCreate}
    >
      <FormTextarea
        className="gap-0 pt-4"
        controlClassName="min-h-52 resize-none border-0 px-4 text-xl leading-relaxed focus-visible:ring-0 aria-invalid:ring-0 md:text-xl"
        error={fieldError("message")}
        id="sav-message"
        label={t.message}
        labelClassName="px-4 pb-1"
        onValueChange={setMessage}
        required
        value={message}
      />
      <div className="grid divide-y divide-border border-t border-border md:grid-cols-3 md:divide-x md:divide-y-0">
        <FormField
          {...INLINE_FIELD}
          error={fieldError("subject")}
          id="sav-subject"
          label={t.subject}
          onValueChange={setSubject}
          required
          value={subject}
        />
        <FormField
          {...INLINE_FIELD}
          error={fieldError("orderNumber")}
          id="sav-order"
          label={t.order}
          onValueChange={setOrderNumber}
          placeholder="ZB-2026-0001"
          value={orderNumber}
        />
        <FormField
          {...INLINE_FIELD}
          autoComplete="email"
          error={fieldError("email")}
          id="sav-email"
          inputMode="email"
          label={t.email}
          onValueChange={setEmail}
          type="email"
          value={email}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-muted p-4">
        <div className="min-w-0 flex-1 basis-60 text-sm">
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

  async function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (lookup.locked) return
    const key = { savNumber: savNumber.trim(), trackingCode: trackingCode.trim() }
    setError(null)
    lookup.set("loading")
    try {
      const thread = await rpc.sav.lookup(key)
      await lookup.succeed()
      onOpen({ key, thread, justCreated: false })
    } catch {
      setError(t.lookupError)
      lookup.set("error")
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold">{t.followTitle}</h2>
      <form className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end" onSubmit={handleLookup}>
        <FormField
          id="lookup-number"
          label={t.number}
          onValueChange={setSavNumber}
          placeholder="SAV-2026-0001"
          required
          value={savNumber}
        />
        <FormField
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

  async function handleRefresh() {
    if (refresh.locked) return
    setRefreshError(null)
    refresh.set("loading")
    try {
      onUpdated(await rpc.sav.lookup(key))
      refresh.set("success")
    } catch {
      setRefreshError(t.lookupError)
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
      onUpdated(await rpc.sav.reply({ ...key, body }))
      setBody("")
      reply.set("success")
    } catch {
      setReplyError(t.replyError)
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
          error={replyError}
          id="sav-reply"
          label={t.reply}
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

"use client"

import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { ActionButton } from "@/components/molecules/action-button"
import { cn } from "@/lib/utils"
import {
  ACTION_CLASS,
  DemoNote,
  ErrorText,
  Field,
  QUIET_CLASS,
  TITLE_CLASS,
  useDemoAction,
} from "./shared"
import type { VariantKey } from "./variants"

export const SAV_STAGES = {
  nouvelle: "Nouvelle",
  fil: "Fil ouvert",
} as const
export type SavStage = keyof typeof SAV_STAGES

const REQUEST = {
  number: "SAV-2026-0007",
  code: "P4TR-81WZ",
  subject: "Taille trop petite",
  order: "ZB-2026-0042",
}
const SUBJECTS = ["Taille", "Livraison", "Défaut", "Paiement", "Autre"]

type Message = { id: string; author: "client" | "admin"; date: string; body: string }
const THREAD: readonly Message[] = [
  {
    id: "m1",
    author: "client",
    date: "26/12/2026",
    body: "Le tee Oversize en L est trop petit. Puis-je l'échanger contre un XL ?",
  },
  {
    id: "m2",
    author: "admin",
    date: "27/12/2026",
    body: "Oui, rapportez-le au point de retrait avec votre reçu.",
  },
]

function useSav(stage: SavStage, setStage: (stage: SavStage) => void) {
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [order, setOrder] = useState("")
  const [email, setEmail] = useState("")
  const [number, setNumber] = useState(REQUEST.number)
  const [code, setCode] = useState(REQUEST.code)
  const [reply, setReply] = useState("")
  const [sent, setSent] = useState<{ subject: string; messages: readonly Message[] } | null>(null)
  const [answers, setAnswers] = useState<readonly Message[]>([])
  const [createError, setCreateError] = useState<string | null>(null)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const create = useDemoAction()
  const lookup = useDemoAction()
  const answer = useDemoAction()

  return {
    subject,
    setSubject,
    message,
    setMessage,
    order,
    setOrder,
    email,
    setEmail,
    number,
    setNumber,
    code,
    setCode,
    reply,
    setReply,
    createError,
    lookupError,
    create,
    lookup,
    answer,
    opened: stage === "fil",
    status: sent ? "Ouverte" : "En cours",
    title: sent?.subject ?? REQUEST.subject,
    messages: [...(sent?.messages ?? THREAD), ...answers],
    restart() {
      setSent(null)
      setAnswers([])
      setStage("nouvelle")
    },
    open() {
      setSent(null)
      setAnswers([])
      setStage("fil")
    },
    submit() {
      setCreateError(null)
      if (!subject.trim() || !message.trim()) {
        create.run("error", () => setCreateError("Indiquez un objet et un message."))
        return
      }
      create.run("success", () => {
        setSent({
          subject,
          messages: [{ id: "new", author: "client", date: "Aujourd'hui", body: message }],
        })
        setAnswers([])
        setSubject("")
        setMessage("")
        setStage("fil")
      })
    },
    find() {
      setLookupError(null)
      if (number.trim() === REQUEST.number && code.trim() === REQUEST.code) {
        lookup.run("success", () => {
          setSent(null)
          setStage("fil")
        })
      } else {
        lookup.run("error", () =>
          setLookupError("Numéro de demande ou code de suivi SAV invalide."),
        )
      }
    },
    send() {
      if (!reply.trim()) {
        answer.run("error")
        return
      }
      answer.run("success", () => {
        setAnswers((previous) => [
          ...previous,
          { id: `r${previous.length}`, author: "client", date: "Aujourd'hui", body: reply },
        ])
        setReply("")
      })
    },
  }
}
type Sav = ReturnType<typeof useSav>
type Look = { className?: string; inputClassName?: string; labelClassName?: string }

function onSubmit(action: () => void) {
  return (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    action()
  }
}

function SubjectField({ model, ...look }: { model: Sav } & Look) {
  return (
    <Field
      id="proto-subject"
      label="Objet"
      onValueChange={model.setSubject}
      value={model.subject}
      {...look}
    />
  )
}
function OrderField({ model, ...look }: { model: Sav } & Look) {
  return (
    <Field
      id="proto-order"
      label="Numéro de commande (facultatif)"
      onValueChange={model.setOrder}
      placeholder="ZB-2026-0001"
      value={model.order}
      {...look}
    />
  )
}
function EmailField({ model, ...look }: { model: Sav } & Look) {
  return (
    <Field
      id="proto-email"
      label="E-mail (facultatif)"
      onValueChange={model.setEmail}
      type="email"
      value={model.email}
      {...look}
    />
  )
}
function MessageField({ model, ...look }: { model: Sav } & Look) {
  return (
    <div className={cn("flex flex-col gap-2", look.className)}>
      <Label className={cn("text-sm font-semibold", look.labelClassName)} htmlFor="proto-message">
        Message
      </Label>
      <Textarea
        className={cn("min-h-32 px-3 py-3 text-base md:text-base", look.inputClassName)}
        id="proto-message"
        onChange={(event) => model.setMessage(event.target.value)}
        value={model.message}
      />
    </div>
  )
}

function SendButton({ model, className }: { model: Sav; className?: string }) {
  return (
    <ActionButton
      className={cn(ACTION_CLASS, className)}
      errorLabel="Envoyer la demande"
      idleLabel="Envoyer la demande"
      loadingLabel="Envoi…"
      status={model.create.status}
      successLabel="Envoyée"
      type="submit"
    />
  )
}

function FollowForm({ model, className }: { model: Sav; className?: string }) {
  return (
    <form className={cn("grid gap-4", className)} onSubmit={onSubmit(model.find)}>
      <Field
        id="proto-sav-number"
        inputClassName="bg-background"
        label="Numéro de demande"
        onValueChange={model.setNumber}
        required
        value={model.number}
      />
      <Field
        id="proto-sav-code"
        inputClassName="bg-background"
        label="Code de suivi SAV"
        onValueChange={model.setCode}
        required
        value={model.code}
      />
      <ActionButton
        className={ACTION_CLASS}
        errorLabel="Consulter le suivi"
        idleLabel="Consulter le suivi"
        loadingLabel="Recherche…"
        status={model.lookup.status}
        successLabel="Trouvée"
        type="submit"
      />
      <div className="col-span-full empty:hidden">
        <ErrorText>{model.lookupError}</ErrorText>
      </div>
    </form>
  )
}

/** Numéro et code à conserver : toujours visibles quand une demande est ouverte. */
function Credentials({ model, className }: { model: Sav; className?: string }) {
  return (
    <dl className={cn("flex flex-wrap gap-x-8 gap-y-2 text-sm", className)}>
      <div>
        <dt className="text-muted-foreground">Numéro de demande</dt>
        <dd className="text-base font-bold tabular-nums">{REQUEST.number}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Code de suivi SAV, à conserver</dt>
        <dd className="font-mono text-base font-bold">{REQUEST.code}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">État</dt>
        <dd className="text-base font-bold">{model.status}</dd>
      </div>
    </dl>
  )
}

function ReplyForm({ model, className }: { model: Sav; className?: string }) {
  return (
    <form className={cn("space-y-3", className)} onSubmit={onSubmit(model.send)}>
      <Label className="text-sm font-semibold" htmlFor="proto-reply">
        Votre réponse
      </Label>
      <Textarea
        className="min-h-24 bg-background px-3 py-3 text-base md:text-base"
        id="proto-reply"
        onChange={(event) => model.setReply(event.target.value)}
        value={model.reply}
      />
      <ActionButton
        className={ACTION_CLASS}
        errorLabel="Répondre"
        idleLabel="Répondre"
        loadingLabel="Envoi…"
        status={model.answer.status}
        successLabel="Envoyée"
        type="submit"
      />
    </form>
  )
}

function author(message: Message) {
  return message.author === "admin" ? "ZAMBIA STORE" : "Vous"
}

/** Fil en lecture continue, sans bulles. */
function ReadingThread({ model }: { model: Sav }) {
  return (
    <ol className="divide-y divide-border border-y border-border">
      {model.messages.map((message) => (
        <li className="space-y-1 py-4" key={message.id}>
          <p className="text-sm">
            <span className="font-bold">{author(message)}</span>{" "}
            <span className="text-muted-foreground">{message.date}</span>
          </p>
          <p className="max-w-prose text-base leading-relaxed whitespace-pre-wrap">
            {message.body}
          </p>
        </li>
      ))}
    </ol>
  )
}

function NewRequestButton({ model, onRestart }: { model: Sav; onRestart?: () => void }) {
  return (
    <Button
      className={cn(QUIET_CLASS, "-ml-4")}
      onClick={() => {
        model.restart()
        onRestart?.()
      }}
      type="button"
      variant="ghost"
    >
      Ouvrir une autre demande
    </Button>
  )
}

/** A : libellés à gauche, valeurs à droite, comme un registre. */
function VariantA({ model }: { model: Sav }) {
  const row = "grid gap-2 border-b border-border py-4 md:grid-cols-[16rem_1fr] md:items-start"
  const look = {
    className: row,
    labelClassName: "md:min-h-12",
  }
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className={TITLE_CLASS}>Service après-vente</h1>
        <DemoNote />
      </div>
      <FollowForm className="bg-muted p-4 md:grid-cols-[1fr_1fr_auto] md:items-end" model={model} />
      {model.opened ? (
        <section className="space-y-5">
          <h2 className="text-xl font-bold">{model.title}</h2>
          <Credentials model={model} />
          <table className="w-full border-t-2 border-foreground text-left text-base">
            <thead className="sr-only">
              <tr>
                <th>Auteur et date</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {model.messages.map((message) => (
                <tr
                  className="grid border-b border-border py-3 md:grid-cols-[16rem_1fr]"
                  key={message.id}
                >
                  <th className="text-sm font-bold" scope="row">
                    {author(message)}
                    <span className="ml-2 font-normal text-muted-foreground md:ml-0 md:block">
                      {message.date}
                    </span>
                  </th>
                  <td className="max-w-prose">{message.body}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ReplyForm className="md:pl-[16rem]" model={model} />
          <NewRequestButton model={model} />
        </section>
      ) : (
        <form noValidate onSubmit={onSubmit(model.submit)}>
          <h2 className="border-b-2 border-foreground pb-3 text-xl font-bold">
            Ouvrir une demande SAV
          </h2>
          <SubjectField model={model} {...look} />
          <OrderField model={model} {...look} />
          <EmailField model={model} {...look} />
          <MessageField model={model} {...look} />
          <div className="space-y-3 pt-5 md:pl-[16.5rem]">
            <ErrorText>{model.createError}</ErrorText>
            <SendButton model={model} />
          </div>
        </form>
      )}
    </div>
  )
}

/** B : les demandes à gauche, le fil ou le formulaire à droite. */
function VariantB({ model }: { model: Sav }) {
  const entry = (current: boolean) =>
    cn(
      "min-h-14 w-full border-b border-border px-3 py-3 text-left text-sm outline-offset-[-2px] transition-colors duration-[var(--duration-quick)] focus-visible:outline-2 focus-visible:outline-ring",
      current ? "bg-foreground text-background" : "hover:bg-muted",
    )
  return (
    <div className="grid gap-8 lg:grid-cols-[20rem_1fr] lg:gap-10">
      <aside className="space-y-8">
        <h1 className={TITLE_CLASS}>Service après-vente</h1>
        <nav aria-label="Demandes SAV" className="border-t border-border">
          <button
            aria-current={!model.opened || undefined}
            className={cn(entry(!model.opened), "font-bold")}
            onClick={model.restart}
            type="button"
          >
            Ouvrir une demande
          </button>
          <button
            aria-current={model.opened || undefined}
            className={entry(model.opened)}
            onClick={model.open}
            type="button"
          >
            <span className="block font-bold">{model.title}</span>
            <span className="tabular-nums">
              {REQUEST.number}, {model.status.toLowerCase()}
            </span>
          </button>
        </nav>
        <details className="border-b border-border">
          <summary className="flex min-h-12 cursor-pointer items-center px-3 text-base font-bold focus-visible:outline-2 focus-visible:outline-ring">
            Suivre une autre demande
          </summary>
          <FollowForm className="pt-2 pb-5" model={model} />
        </details>
      </aside>
      <div className="space-y-6">
        <DemoNote />
        {model.opened ? (
          <>
            <h2 className="text-2xl font-bold">{model.title}</h2>
            <Credentials model={model} />
            <ReadingThread model={model} />
            <ReplyForm model={model} />
          </>
        ) : (
          <form className="space-y-5" noValidate onSubmit={onSubmit(model.submit)}>
            <h2 className="text-2xl font-bold">Ouvrir une demande SAV</h2>
            <SubjectField model={model} />
            <div className="grid gap-5 sm:grid-cols-2">
              <OrderField model={model} />
              <EmailField model={model} />
            </div>
            <MessageField inputClassName="min-h-48" model={model} />
            <ErrorText>{model.createError}</ErrorText>
            <SendButton model={model} />
          </form>
        )}
      </div>
    </div>
  )
}

/** C : trois questions, une par écran. */
function VariantC({ model }: { model: Sav }) {
  const [step, setStep] = useState(1)
  const titles = ["Quel est l'objet ?", "Que se passe-t-il ?", "Comment vous retrouver ?"]
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-8 py-2 sm:py-8">
      <DemoNote />
      {model.opened ? (
        <>
          <h1 className={TITLE_CLASS}>{model.title}</h1>
          <Credentials model={model} className="bg-muted p-4" />
          <ReadingThread model={model} />
          <ReplyForm model={model} />
          <NewRequestButton model={model} onRestart={() => setStep(1)} />
        </>
      ) : (
        <form className="space-y-6" noValidate onSubmit={onSubmit(model.submit)}>
          <div className="space-y-3">
            <h1 className={TITLE_CLASS}>{titles[step - 1]}</h1>
            <p className="text-sm text-muted-foreground tabular-nums">Question {step} sur 3</p>
          </div>
          {step === 1 && (
            <ul className="border-t border-border">
              {SUBJECTS.map((subject) => (
                <li className="border-b border-border" key={subject}>
                  <button
                    className="min-h-14 w-full px-1 text-left text-lg font-semibold transition-[background-color,padding] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:bg-muted hover:pl-4 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                    onClick={() => {
                      model.setSubject(subject)
                      setStep(2)
                    }}
                    type="button"
                  >
                    {subject}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {step === 2 && (
            <>
              <MessageField inputClassName="min-h-48 text-lg md:text-lg" model={model} />
              <Button
                className={cn(ACTION_CLASS, "w-full")}
                disabled={!model.message.trim()}
                onClick={() => setStep(3)}
                type="button"
              >
                Continuer
              </Button>
            </>
          )}
          {step === 3 && (
            <>
              <OrderField model={model} />
              <EmailField model={model} />
              <ErrorText>{model.createError}</ErrorText>
              <SendButton className="w-full" model={model} />
            </>
          )}
          {step > 1 && (
            <Button
              className={cn(QUIET_CLASS, "w-full")}
              onClick={() => setStep(step - 1)}
              type="button"
              variant="ghost"
            >
              Revenir à la question précédente
            </Button>
          )}
        </form>
      )}
      {!model.opened && step === 1 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold">Vous avez déjà un numéro de demande ?</h2>
          <FollowForm model={model} />
        </section>
      )}
    </div>
  )
}

/** D : une grande zone de message, le reste tient dans une ligne. */
function VariantD({ model }: { model: Sav }) {
  const inline = {
    className: "gap-1 px-4 pt-3",
    inputClassName: "min-h-11 border-0 px-0 focus-visible:ring-0",
  }
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="space-y-3">
        <h1 className={TITLE_CLASS}>
          {model.opened ? model.title : "Dites-nous ce qui ne va pas"}
        </h1>
        <DemoNote />
      </div>
      {model.opened ? (
        <>
          <Credentials model={model} className="border-y-2 border-foreground py-4" />
          <ReadingThread model={model} />
          <ReplyForm model={model} />
          <NewRequestButton model={model} />
        </>
      ) : (
        <>
          <form
            className="border border-input transition-colors focus-within:border-foreground"
            noValidate
            onSubmit={onSubmit(model.submit)}
          >
            <MessageField
              className="gap-0 pt-4"
              inputClassName="min-h-52 resize-none border-0 px-4 text-xl leading-relaxed focus-visible:ring-0 md:text-xl"
              labelClassName="px-4"
              model={model}
            />
            <div className="grid divide-y divide-border border-t border-border md:grid-cols-3 md:divide-x md:divide-y-0">
              <SubjectField model={model} {...inline} />
              <OrderField model={model} {...inline} />
              <EmailField model={model} {...inline} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-muted p-4">
              <div className="text-sm">
                {model.createError ? (
                  <ErrorText>{model.createError}</ErrorText>
                ) : (
                  "Vous recevrez un numéro et un code secret pour suivre la réponse."
                )}
              </div>
              <SendButton className="w-full sm:w-auto" model={model} />
            </div>
          </form>
          <section className="space-y-4">
            <h2 className="text-lg font-bold">Vous avez déjà un numéro de demande ?</h2>
            <FollowForm className="md:grid-cols-[1fr_1fr_auto] md:items-end" model={model} />
          </section>
        </>
      )}
    </div>
  )
}

function Bubble({ own, children }: { own?: boolean; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "w-fit max-w-[88%] px-4 py-3 text-base leading-relaxed sm:max-w-[75%]",
        own ? "ml-auto bg-foreground text-background" : "bg-muted",
      )}
    >
      {children}
    </div>
  )
}

/** E : ouvrir et suivre une demande se passent dans le même fil. */
function VariantE({ model }: { model: Sav }) {
  const [following, setFollowing] = useState(false)
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-3">
        <h1 className={TITLE_CLASS}>{model.opened ? model.title : "Écrivez au SAV"}</h1>
        <DemoNote />
      </div>
      {model.opened ? (
        <>
          <Credentials model={model} className="border-b border-border pb-4" />
          <ol className="space-y-4">
            {model.messages.map((message) => (
              <li key={message.id}>
                <Bubble own={message.author === "client"}>
                  <p className="text-sm font-bold">
                    {author(message)}, {message.date}
                  </p>
                  <p className="whitespace-pre-wrap">{message.body}</p>
                </Bubble>
              </li>
            ))}
          </ol>
          <ReplyForm className="border-t border-border pt-5" model={model} />
          <NewRequestButton model={model} />
        </>
      ) : (
        <div className="space-y-4">
          <Bubble>Ouvrez-vous une demande ou suivez-vous une réponse ?</Bubble>
          <fieldset className="flex flex-wrap justify-end gap-2">
            <legend className="sr-only">Type d&apos;échange</legend>
            {[false, true].map((value) => (
              <Button
                aria-pressed={following === value}
                className={cn(
                  QUIET_CLASS,
                  following === value &&
                    "bg-foreground text-background hover:bg-foreground hover:text-background",
                )}
                key={String(value)}
                onClick={() => setFollowing(value)}
                type="button"
                variant="outline"
              >
                {value ? "Suivre une demande" : "Ouvrir une demande"}
              </Button>
            ))}
          </fieldset>
          {following ? (
            <>
              <Bubble>Indiquez le numéro et le code reçus après l&apos;envoi.</Bubble>
              <FollowForm className="ml-auto max-w-[88%] sm:max-w-[75%]" model={model} />
            </>
          ) : (
            <form className="space-y-4" noValidate onSubmit={onSubmit(model.submit)}>
              <Bubble>Quel est l&apos;objet ?</Bubble>
              <div className="ml-auto flex max-w-[88%] flex-wrap justify-end gap-2">
                {SUBJECTS.map((subject) => (
                  <Button
                    aria-pressed={model.subject === subject}
                    className={cn(
                      QUIET_CLASS,
                      model.subject === subject &&
                        "bg-foreground text-background hover:bg-foreground hover:text-background",
                    )}
                    key={subject}
                    onClick={() => model.setSubject(subject)}
                    type="button"
                    variant="outline"
                  >
                    {subject}
                  </Button>
                ))}
              </div>
              <Bubble>Décrivez la situation. La commande et l&apos;e-mail sont facultatifs.</Bubble>
              <div className="ml-auto max-w-[88%] space-y-4 sm:max-w-[75%]">
                <MessageField model={model} />
                <OrderField model={model} />
                <EmailField model={model} />
                <ErrorText>{model.createError}</ErrorText>
                <SendButton className="w-full" model={model} />
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}

const VARIANTS = { A: VariantA, B: VariantB, C: VariantC, D: VariantD, E: VariantE }

export function SavVariant({
  variant,
  stage,
  setStage,
}: {
  variant: VariantKey
  stage: SavStage
  setStage: (stage: SavStage) => void
}) {
  const model = useSav(stage, setStage)
  const Variant = VARIANTS[variant]
  return <Variant model={model} />
}

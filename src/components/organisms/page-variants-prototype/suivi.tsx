"use client"

import {
  CheckmarkCircle02Icon,
  Clock01Icon,
  DeliveryTruck01Icon,
  PackageReceiveIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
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

export const TRACKING_STAGES = {
  recherche: "Recherche",
  recue: "Reçue, à payer",
  preuve: "Preuve en attente",
  en_suivi: "En suivi",
} as const
export type TrackingStage = keyof typeof TRACKING_STAGES

const ORDER = {
  number: "ZB-2026-0042",
  code: "K7QD-93MX",
  customer: "Awa K.",
  address: "Cocody, Abidjan",
  date: "26/12/2026",
  total: 34_000,
  lines: [
    { name: "Tee Oversize", detail: "Noir profond, L", quantity: 2, total: 24_000 },
    { name: "Tee Classique", detail: "Blanc coton, M", quantity: 1, total: 10_000 },
  ],
  carrier: "Livreur Abidjan Sud",
  carrierNumber: "TRK-0042",
}

const PAYMENTS = [
  { id: "wave", label: "Wave", value: "+225 07 00 00 00 01" },
  { id: "orange", label: "Orange Money", value: "+225 07 00 00 00 02" },
  { id: "mtn", label: "MTN MoMo", value: "+225 05 00 00 00 03" },
]

const SAVED: readonly { number: string; date: string; stage: TrackingStage }[] = [
  { number: ORDER.number, date: ORDER.date, stage: "recue" },
  { number: "ZB-2026-0031", date: "18/12/2026", stage: "preuve" },
  { number: "ZB-2026-0017", date: "02/12/2026", stage: "en_suivi" },
]

const STATUS = {
  recue: { label: "Reçue", icon: Clock01Icon },
  preuve: { label: "Reçue, preuve en attente", icon: Clock01Icon },
  en_suivi: { label: "En suivi", icon: DeliveryTruck01Icon },
}

const SUMMARY = {
  recue: "Votre commande attend sa preuve de paiement.",
  preuve: "Votre preuve est en cours de vérification.",
  en_suivi: "Votre commande est en route.",
}

function useTracking(stage: TrackingStage, setStage: (stage: TrackingStage) => void) {
  const [number, setNumber] = useState(ORDER.number)
  const [code, setCode] = useState(ORDER.code)
  const [error, setError] = useState<string | null>(null)
  const lookup = useDemoAction()
  const opened = stage === "recherche" ? null : stage
  const orderNumber = SAVED.some((entry) => entry.number === number) ? number : ORDER.number

  function search() {
    setError(null)
    const known = SAVED.find((entry) => entry.number === number.trim())
    if (known && code.trim() === ORDER.code) {
      lookup.run("success", () => setStage(known.stage))
    } else {
      lookup.run("error", () => setError("Numéro de commande ou code de suivi invalide."))
    }
  }

  return { number, setNumber, code, setCode, error, lookup, opened, orderNumber, search, setStage }
}
type Tracking = ReturnType<typeof useTracking>

function Status({ stage }: { stage: keyof typeof STATUS }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold">
      <HugeiconsIcon
        aria-hidden="true"
        className="size-5 shrink-0"
        icon={STATUS[stage].icon}
        strokeWidth={2}
      />
      {STATUS[stage].label}
    </span>
  )
}

function SearchButton({ model, className }: { model: Tracking; className?: string }) {
  return (
    <ActionButton
      className={cn(ACTION_CLASS, className)}
      errorLabel="Consulter ma commande"
      idleLabel="Consulter ma commande"
      loadingLabel="Recherche…"
      status={model.lookup.status}
      successLabel="Trouvée"
      type="submit"
    />
  )
}

function SearchForm({
  model,
  className,
  children,
}: {
  model: Tracking
  className?: string
  children: React.ReactNode
}) {
  return (
    <form
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        model.search()
      }}
    >
      {children}
    </form>
  )
}

function NumberField({ model, ...rest }: { model: Tracking } & FieldLook) {
  return (
    <Field
      id="proto-number"
      label="Numéro de commande"
      onValueChange={model.setNumber}
      required
      value={model.number}
      {...rest}
    />
  )
}
function CodeField({ model, ...rest }: { model: Tracking } & FieldLook) {
  return (
    <Field
      id="proto-code"
      label="Code de suivi"
      onValueChange={model.setCode}
      required
      value={model.code}
      {...rest}
    />
  )
}
type FieldLook = { className?: string; inputClassName?: string; labelClassName?: string }

function Lines() {
  return (
    <ul className="text-sm">
      {ORDER.lines.map((line) => (
        <li className="flex justify-between gap-4 border-b border-border py-3" key={line.name}>
          <span>
            <span className="font-semibold">
              {line.quantity} × {line.name}
            </span>
            <span className="block text-muted-foreground">{line.detail}</span>
          </span>
          <PriceFcfa amount={line.total} className="shrink-0 font-medium" />
        </li>
      ))}
      <li className="flex justify-between gap-4 pt-3 text-base font-bold">
        <span>Total</span>
        <PriceFcfa amount={ORDER.total} />
      </li>
    </ul>
  )
}

function Payments() {
  const [copied, setCopied] = useState("")
  return (
    <ul className="text-sm">
      {PAYMENTS.map((method) => (
        <li
          className="flex items-center justify-between gap-3 border-b border-border py-1.5"
          key={method.id}
        >
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2 font-semibold">
              {method.label} <TransparencyBadge />
            </span>
            <span className="tabular-nums">{method.value}</span>
          </span>
          <Button
            aria-label={`Copier le numéro ${method.label}`}
            className={QUIET_CLASS}
            onClick={() => {
              void navigator.clipboard?.writeText(method.value).catch(() => undefined)
              setCopied(method.id)
            }}
            type="button"
            variant="ghost"
          >
            {copied === method.id ? "Copié" : "Copier"}
          </Button>
        </li>
      ))}
    </ul>
  )
}

function ProofForm({ model, className }: { model: Tracking; className?: string }) {
  const file = useRef<HTMLInputElement>(null)
  const upload = useDemoAction()
  const [error, setError] = useState<string | null>(null)
  if (model.opened === "preuve") {
    return (
      <p className="flex items-center gap-2 text-sm font-medium">
        <HugeiconsIcon aria-hidden="true" className="size-5" icon={Clock01Icon} strokeWidth={2} />
        Fichier reçu. Il sera vérifié à la main.
      </p>
    )
  }
  if (model.opened === "en_suivi") {
    return (
      <p className="flex items-center gap-2 text-sm font-medium">
        <HugeiconsIcon
          aria-hidden="true"
          className="size-5"
          icon={CheckmarkCircle02Icon}
          strokeWidth={2}
        />
        Preuve acceptée
      </p>
    )
  }
  return (
    <form
      className={cn("flex flex-col gap-3", className)}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setError(null)
        if (file.current?.files?.length) upload.run("success", () => model.setStage("preuve"))
        else upload.run("error", () => setError("Choisissez un fichier."))
      }}
    >
      <Label className="text-sm font-semibold" htmlFor="proto-proof">
        Fichier de preuve
      </Label>
      <Input
        accept="application/pdf,image/png,image/jpeg,image/webp"
        aria-describedby="proto-proof-hint"
        className="h-12 px-3 py-2.5 text-sm file:mr-3 file:text-sm md:text-sm"
        id="proto-proof"
        ref={file}
        type="file"
      />
      <p className="text-sm text-muted-foreground" id="proto-proof-hint">
        PDF, PNG, JPEG ou WebP, 5 Mo maximum.
      </p>
      <ErrorText>{error}</ErrorText>
      <ActionButton
        className={cn(ACTION_CLASS, "w-full sm:w-fit")}
        errorLabel="Envoyer la preuve"
        idleLabel="Envoyer la preuve"
        loadingLabel="Envoi en cours…"
        status={upload.status}
        successLabel="Reçue"
        type="submit"
      />
    </form>
  )
}

function Delivery({ stage }: { stage: TrackingStage }) {
  return (
    <div className="space-y-1 text-sm">
      <p>
        {ORDER.customer}, {ORDER.address}
      </p>
      {stage === "en_suivi" ? (
        <p>
          <span className="font-semibold">{ORDER.carrier}</span>, numéro {ORDER.carrierNumber}
        </p>
      ) : (
        <p className="text-muted-foreground">
          Le transporteur s&apos;affiche ici après la validation.
        </p>
      )}
    </div>
  )
}

/** A : tout dans un tableau, comparaison et lecture rapide. */
function VariantA({ model }: { model: Tracking }) {
  const cell = "border-b border-border py-3 pr-4 text-left align-top"
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className={TITLE_CLASS}>Suivi de commande</h1>
        <DemoNote />
      </div>
      <SearchForm
        className="grid gap-4 bg-muted p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        model={model}
      >
        <NumberField inputClassName="bg-background" model={model} />
        <CodeField inputClassName="bg-background" model={model} />
        <SearchButton model={model} />
        <div className="empty:hidden sm:col-span-3">
          <ErrorText>{model.error}</ErrorText>
        </div>
      </SearchForm>
      {model.opened && (
        <div className="space-y-8">
          <dl className="grid grid-cols-2 gap-px border-y-2 border-foreground bg-border lg:grid-cols-4">
            {[
              ["Commande", model.orderNumber],
              ["État", <Status key="status" stage={model.opened} />],
              ["Date", ORDER.date],
              ["Total", <PriceFcfa amount={ORDER.total} key="total" />],
            ].map(([term, value]) => (
              <div className="bg-background py-3 pr-3" key={String(term)}>
                <dt className="text-sm text-muted-foreground">{term}</dt>
                <dd className="mt-1 text-base font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
            <table className="w-full self-start text-sm">
              <caption className="pb-2 text-left text-lg font-bold">Lignes</caption>
              <thead className="text-muted-foreground">
                <tr>
                  <th className={cell}>Produit</th>
                  <th className={cell}>Qté</th>
                  <th className={cn(cell, "pr-0 text-right")}>Montant</th>
                </tr>
              </thead>
              <tbody>
                {ORDER.lines.map((line) => (
                  <tr key={line.name}>
                    <td className={cell}>
                      <span className="font-semibold">{line.name}</span>
                      <span className="block text-muted-foreground">{line.detail}</span>
                    </td>
                    <td className={cn(cell, "tabular-nums")}>{line.quantity}</td>
                    <td className={cn(cell, "pr-0 text-right")}>
                      <PriceFcfa amount={line.total} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <section className="space-y-3">
              <h2 className="text-lg font-bold">Preuve de paiement</h2>
              {model.opened === "recue" && <Payments />}
              <ProofForm model={model} />
            </section>
          </div>
          <section className="space-y-2 border-t border-border pt-4">
            <h2 className="text-lg font-bold">Livraison</h2>
            <Delivery stage={model.opened} />
          </section>
        </div>
      )}
    </div>
  )
}

/** B : les commandes du coffre local à gauche, la commande ouverte à droite. */
function VariantB({ model }: { model: Tracking }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[19rem_1fr] lg:gap-0">
      <aside className="space-y-8 lg:border-r lg:border-border lg:pr-8">
        <h1 className={TITLE_CLASS}>Suivi de commande</h1>
        <section>
          <h2 className="pb-2 text-base font-bold">Commandes sur cet appareil</h2>
          <ul className="border-t border-border">
            {SAVED.map((entry) => {
              const current = model.opened !== null && model.orderNumber === entry.number
              return (
                <li className="border-b border-border" key={entry.number}>
                  <button
                    aria-current={current || undefined}
                    className={cn(
                      "flex min-h-14 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm outline-offset-[-2px] transition-colors duration-[var(--duration-quick)] focus-visible:outline-2 focus-visible:outline-ring",
                      current ? "bg-foreground text-background" : "hover:bg-muted",
                    )}
                    onClick={() => {
                      model.setNumber(entry.number)
                      model.setCode(ORDER.code)
                      model.setStage(entry.stage)
                    }}
                    type="button"
                  >
                    <span className="font-bold tabular-nums">{entry.number}</span>
                    <span className="tabular-nums">{entry.date}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        <details className="border-b border-border">
          <summary className="flex min-h-12 cursor-pointer items-center px-3 text-base font-bold focus-visible:outline-2 focus-visible:outline-ring">
            Rechercher une commande
          </summary>
          <SearchForm className="space-y-4 pt-2 pb-5" model={model}>
            <NumberField model={model} />
            <CodeField model={model} />
            <ErrorText>{model.error}</ErrorText>
            <SearchButton className="w-full" model={model} />
          </SearchForm>
        </details>
      </aside>
      <div className="space-y-8 lg:pl-8">
        <DemoNote />
        {model.opened ? (
          <>
            <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-foreground pb-4">
              <h2 className="text-2xl font-bold tabular-nums">{model.orderNumber}</h2>
              <Status stage={model.opened} />
            </header>
            <p className="text-lg font-semibold">{SUMMARY[model.opened]}</p>
            <div className="grid gap-10 md:grid-cols-2">
              <section>
                <h3 className="text-base font-bold">Lignes</h3>
                <Lines />
              </section>
              <section className="space-y-3">
                <h3 className="text-base font-bold">Preuve de paiement</h3>
                {model.opened === "recue" && <Payments />}
                <ProofForm model={model} />
              </section>
            </div>
            <section className="space-y-2">
              <h3 className="text-base font-bold">Livraison</h3>
              <Delivery stage={model.opened} />
            </section>
          </>
        ) : (
          <p className="bg-muted px-6 py-16 text-center text-base text-muted-foreground">
            Choisissez une commande ou saisissez son numéro.
          </p>
        )}
      </div>
    </div>
  )
}

/** C : une seule question, puis une seule action à la fois. */
function VariantC({ model }: { model: Tracking }) {
  const [step, setStep] = useState<"number" | "code">("number")
  const summary =
    "flex min-h-14 cursor-pointer items-center justify-between text-base font-semibold marker:content-none focus-visible:outline-2 focus-visible:outline-ring"
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-8 py-2 sm:py-8">
      <DemoNote />
      {!model.opened ? (
        <SearchForm className="space-y-6" model={model}>
          <h1 className={TITLE_CLASS}>
            {step === "number" ? "Quelle commande suivez-vous ?" : "Quel est votre code de suivi ?"}
          </h1>
          <p className="text-base text-muted-foreground">
            {step === "number"
              ? "Le numéro figure sur votre reçu, au format ZB-2026-0001."
              : "Il est secret. Vous l'avez reçu à la validation, à l'écran et sur le reçu."}
          </p>
          {step === "number" ? (
            <>
              <NumberField inputClassName="min-h-16 text-2xl font-bold md:text-2xl" model={model} />
              <Button
                className={cn(ACTION_CLASS, "w-full")}
                disabled={!model.number.trim()}
                onClick={() => setStep("code")}
                type="button"
              >
                Continuer
              </Button>
            </>
          ) : (
            <>
              <CodeField inputClassName="min-h-16 text-2xl font-bold md:text-2xl" model={model} />
              <ErrorText>{model.error}</ErrorText>
              <SearchButton className="w-full" model={model} />
              <Button
                className={cn(QUIET_CLASS, "w-full")}
                onClick={() => setStep("number")}
                type="button"
                variant="ghost"
              >
                Changer le numéro de commande
              </Button>
            </>
          )}
        </SearchForm>
      ) : (
        <>
          <header className="space-y-3">
            <p className="text-base font-semibold tabular-nums">Commande {model.orderNumber}</p>
            <h1 className={TITLE_CLASS}>{SUMMARY[model.opened]}</h1>
          </header>
          {model.opened === "recue" && (
            <p className="text-lg">
              Payez <PriceFcfa amount={ORDER.total} className="font-bold" />, puis envoyez la
              capture.
            </p>
          )}
          {model.opened === "en_suivi" ? (
            <Delivery stage={model.opened} />
          ) : (
            <ProofForm model={model} />
          )}
          <div className="divide-y divide-border border-y border-border">
            {model.opened === "recue" && (
              <details open>
                <summary className={summary}>Où payer</summary>
                <div className="pb-4">
                  <Payments />
                </div>
              </details>
            )}
            <details>
              <summary className={summary}>Lignes et total</summary>
              <div className="pb-4">
                <Lines />
              </div>
            </details>
            <details>
              <summary className={summary}>Livraison</summary>
              <div className="pb-4">
                <Delivery stage={model.opened} />
              </div>
            </details>
          </div>
        </>
      )}
    </div>
  )
}

/** D : la recherche domine en bandeau noir, le résultat tient en une phrase. */
function VariantD({ model }: { model: Tracking }) {
  return (
    <div>
      <section className="-mx-4 -mt-8 bg-foreground px-4 py-10 text-background sm:-mx-6 sm:px-6 sm:py-16">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Où en est votre commande ?
        </h1>
        <SearchForm className="mt-8 space-y-4" model={model}>
          <div className="grid gap-4 bg-background p-4 text-foreground md:grid-cols-[1fr_1fr_auto] md:items-end md:gap-0 md:p-0">
            <NumberField
              className="md:gap-0 md:border-r md:border-border md:pt-3"
              inputClassName="text-lg font-bold md:border-0 md:px-4 md:text-lg"
              labelClassName="md:px-4"
              model={model}
            />
            <CodeField
              className="md:gap-0 md:pt-3"
              inputClassName="text-lg font-bold md:border-0 md:px-4 md:text-lg"
              labelClassName="md:px-4"
              model={model}
            />
            <SearchButton className="md:mr-4 md:mb-3" model={model} />
          </div>
          {model.error && (
            <div className="w-fit bg-background px-3 py-2">
              <ErrorText>{model.error}</ErrorText>
            </div>
          )}
        </SearchForm>
        <DemoNote className="mt-6 [&_[class*=border-dashed]]:text-background" />
      </section>
      {model.opened && (
        <section className="space-y-8 pt-10">
          <div className="space-y-3">
            <h2 className={TITLE_CLASS}>{SUMMARY[model.opened]}</h2>
            <Status stage={model.opened} />
          </div>
          <div className="grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
            <section className="space-y-2 md:pr-6">
              <h3 className="text-lg font-bold">Lignes</h3>
              <Lines />
            </section>
            <section className="space-y-3 md:px-6">
              <h3 className="text-lg font-bold">Preuve de paiement</h3>
              {model.opened === "recue" && <Payments />}
              <ProofForm model={model} />
            </section>
            <section className="space-y-2 md:pl-6">
              <h3 className="text-lg font-bold">Livraison</h3>
              <Delivery stage={model.opened} />
            </section>
          </div>
        </section>
      )}
    </div>
  )
}

/** E : la frise est la page ; chaque étape porte son contenu et son action. */
function VariantE({ model }: { model: Tracking }) {
  const progress = model.opened === "en_suivi" ? 2 : model.opened ? 1 : -1
  const steps = [
    { title: "Réception", icon: PackageReceiveIcon, body: <Lines /> },
    {
      title: "Validation",
      icon: CheckmarkCircle02Icon,
      body: (
        <div className="space-y-5">
          {model.opened === "recue" && (
            <>
              <p className="text-base">
                Payez <PriceFcfa amount={ORDER.total} className="font-bold" /> avec le motif{" "}
                <strong className="tabular-nums">{model.orderNumber}</strong>.
              </p>
              <Payments />
            </>
          )}
          <ProofForm model={model} />
        </div>
      ),
    },
    {
      title: "Suivi",
      icon: DeliveryTruck01Icon,
      body: <Delivery stage={model.opened ?? "recherche"} />,
    },
  ]
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-3">
        <h1 className={TITLE_CLASS}>
          {model.opened ? SUMMARY[model.opened] : "Suivi de commande"}
        </h1>
        <DemoNote />
      </header>
      {model.opened ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-border py-2">
          <p className="text-base font-bold tabular-nums">Commande {model.orderNumber}</p>
          <Button
            className={cn(QUIET_CLASS, "-mx-4 sm:mx-0")}
            onClick={() => model.setStage("recherche")}
            type="button"
            variant="ghost"
          >
            Changer de commande
          </Button>
        </div>
      ) : (
        <SearchForm className="grid gap-4 sm:grid-cols-2" model={model}>
          <NumberField model={model} />
          <CodeField model={model} />
          <div className="space-y-3 sm:col-span-2">
            <ErrorText>{model.error}</ErrorText>
            <SearchButton className="w-full sm:w-fit" model={model} />
          </div>
        </SearchForm>
      )}
      <ol>
        {steps.map((step, index) => {
          const current = index === progress
          const done = index < progress
          return (
            <li
              aria-current={current ? "step" : undefined}
              className="relative grid grid-cols-[2.75rem_1fr] gap-x-4 pb-10 last:pb-0 sm:gap-x-6"
              key={step.title}
            >
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-11 bottom-0 left-[1.3125rem] w-0.5",
                    done ? "bg-foreground" : "bg-border",
                  )}
                />
              )}
              <span
                className={cn(
                  "flex size-11 items-center justify-center",
                  done && "bg-foreground text-background",
                  current && "bg-primary text-primary-foreground",
                  !done && !current && "bg-muted text-muted-foreground",
                )}
              >
                <HugeiconsIcon
                  aria-hidden="true"
                  className="size-5"
                  icon={step.icon}
                  strokeWidth={2}
                />
              </span>
              <div className="min-w-0 space-y-4 pt-2">
                <h2 className="flex flex-wrap items-baseline gap-x-3 text-xl font-bold">
                  {step.title}
                  {model.opened && (
                    <span className="text-sm font-medium text-muted-foreground">
                      {done ? "Terminée" : current ? "En cours" : "À venir"}
                    </span>
                  )}
                </h2>
                {model.opened && step.body}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const VARIANTS = { A: VariantA, B: VariantB, C: VariantC, D: VariantD, E: VariantE }

export function TrackingVariant({
  variant,
  stage,
  setStage,
}: {
  variant: VariantKey
  stage: TrackingStage
  setStage: (stage: TrackingStage) => void
}) {
  const model = useTracking(stage, setStage)
  const Variant = VARIANTS[variant]
  return <Variant model={model} />
}

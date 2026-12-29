import {
  CheckmarkCircle02Icon,
  DeliveryTruck01Icon,
  PackageReceiveIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { cn } from "@/lib/utils"
import type { OrderStatus } from "@/modules/orders/domain"

const STEPS = [
  { id: "recue", icon: PackageReceiveIcon },
  { id: "validee", icon: CheckmarkCircle02Icon },
  { id: "en_suivi", icon: DeliveryTruck01Icon },
] as const
type StepId = (typeof STEPS)[number]["id"]
type StepState = "done" | "current" | "upcoming"

const COPY = {
  fr: {
    steps: { recue: "Réception", validee: "Validation", en_suivi: "Suivi" },
    states: { done: "Terminée", current: "En cours", upcoming: "À venir" },
    pending: "Preuve en attente",
    cancelled: "Commande annulée",
    cancelledNote: "Cette commande a été annulée et ne progressera plus.",
  },
  en: {
    steps: { recue: "Received", validee: "Validation", en_suivi: "Shipping" },
    states: { done: "Done", current: "In progress", upcoming: "To come" },
    pending: "Proof pending",
    cancelled: "Order cancelled",
    cancelledNote: "This order was cancelled and will not progress.",
  },
}

/** Une commande reçue est déjà en validation ; une commande validée attend son expédition. */
const STATES: Record<Exclude<OrderStatus, "annulee">, Record<StepId, StepState>> = {
  recue: { recue: "done", validee: "current", en_suivi: "upcoming" },
  validee: { recue: "done", validee: "done", en_suivi: "upcoming" },
  en_suivi: { recue: "done", validee: "done", en_suivi: "current" },
}

export type OrderTimelineProps = {
  /** Sans statut, la frise annonce seulement les étapes. */
  status?: OrderStatus
  hasPendingProof?: boolean
  locale?: "fr" | "en"
  /** Contenu affiché dans chaque étape. */
  children?: Partial<Record<StepId, React.ReactNode>>
}

/** Chronologie d'une commande : Réception, Validation, Suivi. `annulee` est annoncée à part. */
export function OrderTimeline({
  status,
  hasPendingProof = false,
  locale = "fr",
  children = {},
}: OrderTimelineProps) {
  const t = COPY[locale]
  const cancelled = status === "annulee"
  // Une commande annulée ne progresse plus : on ne garde que les étapes qui ont un contenu.
  const steps = cancelled ? STEPS.filter((step) => children[step.id]) : STEPS

  return (
    <div className="space-y-8">
      {cancelled && (
        <div className="border border-destructive p-4">
          <p className="font-bold text-destructive">{t.cancelled}</p>
          <p className="mt-1 text-sm">{t.cancelledNote}</p>
        </div>
      )}
      <ol>
        {steps.map((step, index) => {
          const state = status && !cancelled ? STATES[status][step.id] : undefined
          return (
            <li
              aria-current={state === "current" ? "step" : undefined}
              className="relative grid grid-cols-[2.75rem_1fr] gap-x-4 pb-10 last:pb-0 sm:gap-x-6"
              key={step.id}
            >
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-11 bottom-0 left-[1.3125rem] w-0.5",
                    state === "done" ? "bg-foreground" : "bg-border",
                  )}
                />
              )}
              <span
                className={cn(
                  "flex size-11 items-center justify-center",
                  state === "done" && "bg-foreground text-background",
                  state === "current" && "bg-primary text-primary-foreground",
                  (!state || state === "upcoming") && "bg-muted text-muted-foreground",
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
                  {t.steps[step.id]}
                  {state && (
                    <span className="text-sm font-medium text-muted-foreground">
                      {step.id === "validee" && state === "current" && hasPendingProof
                        ? t.pending
                        : t.states[state]}
                    </span>
                  )}
                </h2>
                {children[step.id]}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

import { Badge } from "@/components/atoms/badge"
import { cn } from "@/lib/utils"
import type { OrderStatus } from "@/modules/orders/domain"

const STEPS = ["recue", "validee", "en_suivi"] as const

const COPY = {
  fr: {
    steps: { recue: "Réception", validee: "Validation", en_suivi: "Suivi" },
    step: "Étape",
    pending: "Preuve en attente",
    cancelled: "Commande annulée",
    cancelledNote: "Cette commande a été annulée et ne progressera plus.",
  },
  en: {
    steps: { recue: "Received", validee: "Validation", en_suivi: "Shipping" },
    step: "Step",
    pending: "Proof pending",
    cancelled: "Order cancelled",
    cancelledNote: "This order was cancelled and will not progress.",
  },
}

const STEP_INDEX: Record<Exclude<OrderStatus, "annulee">, number> = {
  recue: 0,
  validee: 1,
  en_suivi: 2,
}

export type OrderTimelineProps = {
  status: OrderStatus
  hasPendingProof?: boolean
  locale?: "fr" | "en"
}

/** Frise de suivi à trois étapes (Réception, Validation, Suivi). `annulee` affichée à part. */
export function OrderTimeline({
  status,
  hasPendingProof = false,
  locale = "fr",
}: OrderTimelineProps) {
  const t = COPY[locale]
  if (status === "annulee") {
    return (
      <div className="rounded-sm border border-destructive bg-muted p-4 text-sm">
        <Badge variant="destructive">{t.cancelled}</Badge>
        <p className="mt-2 text-muted-foreground">{t.cancelledNote}</p>
      </div>
    )
  }

  const currentIdx = STEP_INDEX[status]

  return (
    <ol className="grid gap-3 sm:grid-cols-3">
      {STEPS.map((step, index) => {
        const done = index <= currentIdx
        return (
          <li
            className={cn(
              "rounded-sm border p-3",
              done ? "border-2 border-accent-ink bg-muted/40" : "border-border bg-background",
            )}
            key={step}
          >
            <p className="text-xs text-muted-foreground">
              {t.step} {index + 1}
            </p>
            <p className="font-semibold">{t.steps[step]}</p>
            {step === "recue" && hasPendingProof && (
              <Badge className="mt-2" variant="secondary">
                {t.pending}
              </Badge>
            )}
          </li>
        )
      })}
    </ol>
  )
}

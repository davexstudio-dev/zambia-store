import { Badge } from "@/components/atoms/badge"
import { cn } from "@/lib/utils"
import type { OrderStatus } from "@/modules/orders/domain"

const STEPS: readonly { id: Exclude<OrderStatus, "annulee">; label: string }[] = [
  { id: "recue", label: "Réception" },
  { id: "validee", label: "Validation" },
  { id: "en_suivi", label: "Suivi" },
]

const STEP_INDEX: Record<Exclude<OrderStatus, "annulee">, number> = {
  recue: 0,
  validee: 1,
  en_suivi: 2,
}

export type OrderTimelineProps = {
  status: OrderStatus
  hasPendingProof?: boolean
}

/** Frise de suivi à trois étapes (Réception, Validation, Suivi). `annulee` affichée à part. */
export function OrderTimeline({ status, hasPendingProof = false }: OrderTimelineProps) {
  if (status === "annulee") {
    return (
      <div className="rounded-sm border border-destructive bg-muted p-4 text-sm">
        <Badge variant="destructive">Commande annulée</Badge>
        <p className="mt-2 text-muted-foreground">
          Cette commande a été annulée et ne progressera plus.
        </p>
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
            key={step.id}
          >
            <p className="text-xs text-muted-foreground">Étape {index + 1}</p>
            <p className="font-semibold">{step.label}</p>
            {step.id === "recue" && hasPendingProof && (
              <Badge className="mt-2" variant="secondary">
                Preuve en attente
              </Badge>
            )}
          </li>
        )
      })}
    </ol>
  )
}

import { cn } from "@/lib/utils"
import { formatFcfa } from "@/modules/catalog/domain"

export type PriceFcfaProps = {
  amount: number
  className?: string
}

/** Montant en FCFA toujours rendu en chiffres tabulaires (`tabular-nums`). */
export function PriceFcfa({ amount, className }: PriceFcfaProps) {
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>{formatFcfa(amount)}</span>
  )
}

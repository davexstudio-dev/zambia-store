import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/atoms/card"
import { Delta, DeltaIcon, DeltaValue } from "@/components/molecules/delta"

type Stat = {
  label: string
  value: string
  delta: number
  hint: string
}

const stats: readonly Stat[] = [
  {
    label: "Ventes totales",
    value: "28 492 000 FCFA",
    delta: 8.2,
    hint: "vs 30 jours précédents",
  },
  {
    label: "Commandes",
    value: "1 842",
    delta: 4.1,
    hint: "vs 30 jours précédents",
  },
  {
    label: "Panier moyen",
    value: "15 460 FCFA",
    delta: -1.3,
    hint: "vs 30 jours précédents",
  },
  {
    label: "Conversion de la boutique",
    value: "3,06 %",
    delta: 0.6,
    hint: "vs 30 jours précédents",
  },
] as const

export function DashboardStats() {
  return (
    <>
      {stats.map((s) => (
        <StatCard key={s.label} stat={s} />
      ))}
    </>
  )
}

function StatCard({ stat }: { stat: Stat }) {
  const { label, value, delta, hint } = stat
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-normal text-muted-foreground text-xs">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-balance font-semibold text-2xl tabular-nums tracking-tight">{value}</p>
      </CardContent>
      <CardFooter className="gap-1.5 text-xs">
        <Delta value={delta} variant="default">
          <DeltaIcon />
          <DeltaValue />
        </Delta>
        <span className="text-pretty text-muted-foreground">{hint}</span>
      </CardFooter>
    </Card>
  )
}

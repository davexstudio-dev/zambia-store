"use client"

import { ArrowRight02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId, useMemo, useState } from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/atoms/card"
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/atoms/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select"
import { Delta, DeltaIcon, DeltaValue } from "@/components/molecules/delta"
import { formatChartAxisTick, formatChartTooltipDate } from "@/lib/formater"
import { revenueChartDemo } from "@/lib/revenue-chart-data"

const PERIOD_ITEMS = [7, 14, 30, 60, 90].map((days) => ({
  value: String(days),
  label: `${days} derniers jours`,
}))

/** Matches `<Select>`; chart uses the last N days of `revenueChartDemo`. */
type PeriodDays = 7 | 14 | 30 | 60 | 90

// Recharts XAxis: `interval` is tick skip index (0 = all, 1 = every other, …).
const xAxisIntervalByPeriod: Record<PeriodDays, number> = {
  7: 0,
  14: 1,
  30: 3,
  60: 4,
  90: 6,
}

type RevenueRow = {
  date: string
  revenue: number
}

const chartConfig = {
  revenue: {
    label: "Ventes",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

export function RevenueChart() {
  const chartUid = useId().replace(/:/g, "")
  const idAreaGradient = `revenue-area-grad-${chartUid}`
  const [periodDays, setPeriodDays] = useState<PeriodDays>(60)

  const chartRows = useMemo(() => revenueChartDemo.slice(-periodDays), [periodDays])

  // Footer delta: first → last point in the active series (not calendar MoM).
  const growthPct = useMemo(() => {
    const first = chartRows[0]?.revenue ?? 0
    const last = chartRows.at(-1)?.revenue ?? first
    if (!first) {
      return 0
    }
    return ((last - first) / first) * 100
  }, [chartRows])

  // Extra spacing so long ranges don’t collide; pairs with `interval` above.
  let xAxisMinTickGap: number | undefined
  if (periodDays <= 7) {
    xAxisMinTickGap = undefined
  } else {
    xAxisMinTickGap = Math.max(8, Math.min(52, Math.floor(periodDays / 2)))
  }

  return (
    <Card className="md:col-span-2 lg:col-span-4">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-balance">Ventes</CardTitle>
        <Select
          items={PERIOD_ITEMS}
          onValueChange={(v) => {
            setPeriodDays(Number(v) as PeriodDays)
          }}
          value={String(periodDays)}
        >
          <SelectTrigger
            aria-label="Période des ventes"
            className="w-full min-w-36 sm:w-fit"
            size="sm"
          >
            <SelectValue placeholder="Période" />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="7">7 derniers jours</SelectItem>
            <SelectItem value="14">14 derniers jours</SelectItem>
            <SelectItem value="30">30 derniers jours</SelectItem>
            <SelectItem value="60">60 derniers jours</SelectItem>
            <SelectItem value="90">90 derniers jours</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <ChartContainer className="aspect-auto h-60 w-full p-0" config={chartConfig}>
          <AreaChart
            accessibilityLayer
            // Copy so Recharts always sees a mutable array reference.
            data={[...chartRows]}
            margin={{ left: 24, right: 8, top: 8, bottom: 0 }}
          >
            <defs>
              <linearGradient id={idAreaGradient} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--color-revenue)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="var(--color-revenue)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid horizontal={false} strokeDasharray="2 2" />
            <XAxis
              axisLine={false}
              dataKey="date"
              interval={xAxisIntervalByPeriod[periodDays]}
              minTickGap={xAxisMinTickGap}
              tickFormatter={(value) => formatChartAxisTick(String(value), periodDays)}
              tickLine={false}
              tickMargin={8}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  className="min-w-36"
                  indicator="line"
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as RevenueRow | undefined
                    if (!row?.date) {
                      return ""
                    }
                    return formatChartTooltipDate(row.date, "short")
                  }}
                />
              }
            />
            <Area
              dataKey="revenue"
              dot={false}
              fill={`url(#${idAreaGradient})`}
              stroke="var(--color-revenue)"
              strokeWidth={2}
              type="monotone"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-muted-foreground text-xs">
          <Delta value={growthPct}>
            <DeltaIcon />
            <DeltaValue />
          </Delta>
          <p className="inline-flex text-pretty">vs premier jour sur {periodDays} jours.</p>
        </div>
        <Button
          className="text-muted-foreground"
          size="xs"
          variant="ghost"
          render={<a href="#/reports" />}
          nativeButton={false}
        >
          Voir le rapport
          <HugeiconsIcon
            icon={ArrowRight02Icon}
            strokeWidth={2}
            aria-hidden="true"
            data-icon="inline-end"
          />
        </Button>
      </CardFooter>
    </Card>
  )
}

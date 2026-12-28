"use client"

import React from "react"
import { LabelList, Pie, PieChart } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
} from "@/components/atoms/chart"

export type CategoryMixDatum = {
  category: string
  /** Percent of total (0–100). Usually sums to 100. */
  share: number
}

const SLICE_PALETTE = [
  { color: "var(--chart-1)", labelColor: "var(--background)" },
  { color: "var(--chart-2)", labelColor: "var(--background)" },
  { color: "var(--chart-3)", labelColor: "var(--background)" },
  { color: "var(--chart-4)", labelColor: "var(--foreground)" },
  { color: "var(--chart-5)", labelColor: "var(--foreground)" },
] as const

/** At most four named slices; remaining share rolls into a fifth slice, « Autres modèles ». */
const MAX_NAMED_SLICES = 4

/** Rolling window for the mix (days). */
const periodDays = 7

/** Demo mix (sums to 100). Replace or pass `data` on the component. */
const data = [
  { category: "Tee-shirts", share: 22 },
  { category: "Casquettes", share: 22 },
  { category: "Sweats", share: 18 },
  { category: "Maillots", share: 14 },
  { category: "Polos", share: 11 },
  { category: "Lots", share: 8 },
  { category: "Autres", share: 5 },
] as const satisfies readonly CategoryMixDatum[]

/** Sort by share descending, keep top four, merge the rest into « Autres modèles » (max five slices). */
function consolidateTopFourAndOthers(data: readonly CategoryMixDatum[]): CategoryMixDatum[] {
  if (data.length <= MAX_NAMED_SLICES) {
    return [...data]
  }

  const sorted = [...data].sort((a, b) => b.share - a.share)
  const head = sorted.slice(0, MAX_NAMED_SLICES)
  const tail = sorted.slice(MAX_NAMED_SLICES)
  const othersShare = tail.reduce((sum, row) => sum + row.share, 0)

  return [...head, { category: "Autres modèles", share: othersShare }]
}

type SliceRow = {
  key: string
  category: string
  share: number
  fill: string
  labelColor: string
}

function buildSlices(data: readonly CategoryMixDatum[]): {
  chartConfig: ChartConfig
  pieData: SliceRow[]
} {
  const chartConfig: ChartConfig = {
    share: {
      label: "Part",
    },
  }

  const pieData: SliceRow[] = data.map((row, i) => {
    const key = `s${i}`
    const paletteEntry = SLICE_PALETTE[i % SLICE_PALETTE.length]
    chartConfig[key] = {
      label: row.category,
      color: paletteEntry.color,
    }
    return {
      key,
      category: row.category,
      share: row.share,
      fill: `var(--color-${key})`,
      labelColor: paletteEntry.labelColor,
    }
  })

  return { chartConfig, pieData }
}

function renderSliceLabel(props: {
  x?: string | number
  y?: string | number
  value?: unknown
  index?: number
  pieData: readonly SliceRow[]
}) {
  const x = Number(props.x)
  const y = Number(props.y)
  const value = Number(props.value)
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(value)) {
    return null
  }
  const slice = typeof props.index === "number" ? props.pieData[props.index] : undefined
  const fill = slice?.labelColor ?? "var(--foreground)"
  return (
    <text
      dominantBaseline="central"
      fill={fill}
      fontSize={12}
      fontWeight={600}
      textAnchor="middle"
      x={x}
      y={y}
    >
      {`${value}%`}
    </text>
  )
}

export function CategoryRankChart() {
  const { chartConfig, pieData } = React.useMemo(
    () => buildSlices(consolidateTopFourAndOthers(data)),
    [],
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Part des ventes par modèle</CardTitle>
        <CardDescription>{periodDays} derniers jours.</CardDescription>
      </CardHeader>
      <CardContent className="my-auto p-0">
        <ChartContainer className="aspect-auto h-72 w-full" config={chartConfig}>
          <PieChart accessibilityLayer>
            <Pie
              cornerRadius={4}
              data={pieData}
              dataKey="share"
              innerRadius={50}
              nameKey="key"
              outerRadius="88%"
              stroke="var(--card)"
              strokeWidth={4}
            >
              <LabelList
                content={(labelProps) =>
                  renderSliceLabel({
                    x: labelProps.x,
                    y: labelProps.y,
                    value: labelProps.value,
                    index: labelProps.index,
                    pieData,
                  })
                }
                dataKey="share"
                position="inside"
              />
            </Pie>
            <ChartLegend
              content={<ChartLegendContent className="flex flex-wrap gap-3 pt-2" nameKey="key" />}
            />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

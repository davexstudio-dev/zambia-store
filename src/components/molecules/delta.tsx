"use client"
import {
  ArrowDown01Icon,
  ArrowDown02Icon,
  ArrowUp01Icon,
  ArrowUp02Icon,
  MinusSignIcon,
  TradeDownIcon,
  TradeUpIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import * as React from "react"
import { Badge } from "@/components/atoms/badge"
import { cn } from "@/lib/utils"

type DeltaIconVariant = "default" | "trend" | "arrow" | "triangle"
type DeltaVariant = "default" | "badge"

type DeltaContextValue = {
  value: number
}

const DeltaContext = React.createContext<DeltaContextValue | null>(null)

function useDeltaValue() {
  const context = React.useContext(DeltaContext)

  if (!context) {
    throw new Error("DeltaIcon and DeltaValue must be used inside a `Delta` component.")
  }

  return context.value
}

function Delta({
  className,
  value,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & {
  value: number
  variant?: DeltaVariant
}) {
  return (
    <DeltaContext.Provider value={{ value }}>
      {variant === "badge" ? (
        <Badge
          className={cn(
            "gap-1 border-none tabular-nums [&_svg]:size-4 [&_svg]:shrink-0",
            value > 0 ? "bg-primary text-primary-foreground" : "bg-destructive/10 text-destructive",
            className,
          )}
          data-slot="delta"
          variant="secondary"
          {...(props as React.ComponentProps<typeof Badge>)}
        />
      ) : (
        <div
          className={cn(
            "inline-flex items-center gap-1 text-muted-foreground tabular-nums",
            "[&_svg]:size-3 [&_svg]:shrink-0",
            value > 0 ? "text-accent-ink" : "",
            value < 0 ? "text-destructive" : "",
            className,
          )}
          data-slot="delta"
          {...props}
        />
      )}
    </DeltaContext.Provider>
  )
}

function FilledShell({ value, children }: { value: number; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex size-3 shrink-0 items-center justify-center rounded-full",
        "[&_svg]:size-2! [&_svg]:shrink-0 [&_svg]:stroke-3! [&_svg]:text-background",
        value > 0 && "bg-accent-ink",
        value < 0 && "bg-destructive",
        (!value || value === 0) && "bg-muted-foreground",
      )}
      data-slot="delta-icon"
    >
      {children}
    </span>
  )
}

function DeltaIcon({
  variant = "default",
  filled = false,
  className,
  ...props
}: Omit<React.ComponentProps<"svg">, "fill" | "strokeWidth"> & {
  variant?: DeltaIconVariant
  filled?: boolean
}) {
  const resolvedValue = useDeltaValue()

  const mergedClassName = cn(className)

  const shell = (node: React.ReactElement) =>
    filled ? <FilledShell value={resolvedValue}>{node}</FilledShell> : node

  const slotProps = filled ? {} : { "data-slot": "delta-icon" as const }

  if (!resolvedValue || resolvedValue === 0) {
    return shell(
      <HugeiconsIcon
        icon={MinusSignIcon}
        strokeWidth={2}
        {...slotProps}
        className={mergedClassName}
        {...props}
      />,
    )
  }

  if (variant === "triangle") {
    return shell(
      <svg
        {...slotProps}
        aria-hidden="true"
        className={mergedClassName}
        fill="currentColor"
        viewBox="0 0 10 8"
        {...props}
      >
        {resolvedValue < 0 ? <path d="M0 0h10L5 8z" /> : <path d="M5 0 10 8H0z" />}
      </svg>,
    )
  }

  if (resolvedValue > 0) {
    if (variant === "trend") {
      return shell(
        <HugeiconsIcon
          icon={TradeUpIcon}
          strokeWidth={2}
          {...slotProps}
          className={mergedClassName}
          {...props}
        />,
      )
    }

    if (variant === "arrow") {
      return shell(
        <HugeiconsIcon
          icon={ArrowUp02Icon}
          strokeWidth={2}
          {...slotProps}
          className={mergedClassName}
          {...props}
        />,
      )
    }

    return shell(
      <HugeiconsIcon
        icon={ArrowUp01Icon}
        strokeWidth={2}
        {...slotProps}
        className={mergedClassName}
        {...props}
      />,
    )
  }

  if (variant === "trend") {
    return shell(
      <HugeiconsIcon
        icon={TradeDownIcon}
        strokeWidth={2}
        {...slotProps}
        className={mergedClassName}
        {...props}
      />,
    )
  }

  if (variant === "arrow") {
    return shell(
      <HugeiconsIcon
        icon={ArrowDown02Icon}
        strokeWidth={2}
        {...slotProps}
        className={mergedClassName}
        {...props}
      />,
    )
  }

  return shell(
    <HugeiconsIcon
      icon={ArrowDown01Icon}
      strokeWidth={2}
      {...slotProps}
      className={mergedClassName}
      {...props}
    />,
  )
}

function DeltaValue({
  className,
  precision = 1,
  suffix = "%",
  absolute = true,
  ...props
}: React.ComponentProps<"span"> & {
  precision?: number
  suffix?: string
  absolute?: boolean
}) {
  const resolvedValue = useDeltaValue()

  const formattedValue = (absolute ? Math.abs(resolvedValue) : resolvedValue).toLocaleString(
    "fr-FR",
    {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    },
  )

  return (
    <span className={cn("tabular-nums", className)} data-slot="delta-value" {...props}>
      {formattedValue}
      {suffix}
    </span>
  )
}

export { Delta, DeltaIcon, DeltaValue }

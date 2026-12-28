"use client"

import { useEffect, useRef, useState } from "react"

import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import type { ActionButtonStatus } from "@/components/molecules/action-button"
import { cn } from "@/lib/utils"

/** Rejoue les états d'ActionButton sans appel réseau. */
export function useDemoAction() {
  const [status, setStatus] = useState<ActionButtonStatus>("idle")
  const timers = useRef<number[]>([])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(window.clearTimeout)
  }, [])

  function later(callback: () => void, delay: number) {
    timers.current.push(window.setTimeout(callback, delay))
  }

  function run(outcome: "success" | "error", onSettled?: () => void) {
    setStatus("loading")
    later(() => {
      setStatus(outcome)
      later(() => {
        setStatus("idle")
        if (outcome === "success") onSettled?.()
      }, 900)
      if (outcome === "error") onSettled?.()
    }, 700)
  }

  return { status, run }
}

export function DemoNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-2 text-sm", className)}>
      <TransparencyBadge />
      Aperçu avec des données fictives. Rien n&apos;est envoyé.
    </p>
  )
}

export function Field({
  label,
  id,
  className,
  inputClassName,
  labelClassName,
  onValueChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "className"> & {
  label: string
  id: string
  className?: string
  inputClassName?: string
  labelClassName?: string
  onValueChange: (value: string) => void
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <Label className={cn("text-sm font-semibold", labelClassName)} htmlFor={id}>
        {label}
      </Label>
      <Input
        autoComplete="off"
        className={cn("min-h-12 px-3 text-base md:text-base", inputClassName)}
        id={id}
        onChange={(event) => onValueChange(event.target.value)}
        {...props}
      />
    </div>
  )
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  return children ? (
    <p className="text-sm font-medium text-destructive" role="alert">
      {children}
    </p>
  ) : null
}

/** Bouton d'action : libellé lisible et cible de 48 px. */
export const ACTION_CLASS = "min-h-12 px-6 text-sm font-bold"
export const QUIET_CLASS = "min-h-11 px-4 text-sm font-semibold"
export const TITLE_CLASS = "text-3xl font-bold tracking-tight text-balance sm:text-4xl"

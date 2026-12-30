"use client"

import type { VariantProps } from "class-variance-authority"
import { useEffect, useRef } from "react"

import { Button, type buttonVariants } from "@/components/atoms/button"
import { cn } from "@/lib/utils"

export type ActionButtonStatus = "idle" | "loading" | "success" | "error"

export type ActionButtonProps = Omit<React.ComponentProps<typeof Button>, "variant"> & {
  status?: ActionButtonStatus
  idleLabel: React.ReactNode
  loadingLabel?: React.ReactNode
  successLabel?: React.ReactNode
  errorLabel?: React.ReactNode
  idleIcon?: React.ReactNode
  variant?: VariantProps<typeof buttonVariants>["variant"]
}

const STATUS_TO_ICON_KEY: Record<ActionButtonStatus, "a" | "b" | "c" | "d"> = {
  idle: "a",
  loading: "b",
  success: "c",
  error: "d",
}

/**
 * Bouton animé à états (idle, loading, success, error).
 * Combine `t-icon-swap`, `t-success-check` (stroke-draw SVG) et `t-btn-shake`
 * pour fournir un retour visuel clair et accessible sans saut de mise en page.
 */
export function ActionButton({
  status = "idle",
  idleLabel,
  loadingLabel = "Chargement…",
  successLabel = "Terminé",
  errorLabel = "Erreur",
  idleIcon,
  variant = "default",
  disabled,
  className,
  ...props
}: ActionButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const checkPathRef = useRef<SVGPathElement>(null)

  useEffect(() => {
    const path = checkPathRef.current
    if (!path || typeof path.getTotalLength !== "function") return
    const length = Math.ceil(path.getTotalLength()) + 1
    path.style.strokeDasharray = String(length)
    if (status === "success") {
      path.style.strokeDashoffset = String(length)
    }
  }, [status])

  useEffect(() => {
    const el = buttonRef.current
    if (!el || status !== "error") return
    el.classList.remove("is-shaking")
    void el.offsetWidth
    el.classList.add("is-shaking")
    const timer = window.setTimeout(() => el.classList.remove("is-shaking"), 320)
    return () => window.clearTimeout(timer)
  }, [status])

  const resolvedVariant = status === "success" ? "success" : status === "error" ? "error" : variant

  const label =
    status === "loading"
      ? loadingLabel
      : status === "success"
        ? successLabel
        : status === "error"
          ? errorLabel
          : idleLabel

  // Chaque libellé réserve sa largeur : le bouton ne change pas de taille d'un état à l'autre.
  const reserved = new Map<string, boolean>()
  for (const [text, withIcon] of [
    [idleLabel, Boolean(idleIcon)],
    [loadingLabel, true],
    [successLabel, true],
    [errorLabel, true],
  ] as const) {
    if (typeof text === "string") reserved.set(text, withIcon || reserved.get(text) === true)
  }

  return (
    <Button
      aria-busy={status === "loading" || undefined}
      className={cn("t-btn-shake", className)}
      disabled={disabled || status === "loading"}
      ref={buttonRef}
      variant={resolvedVariant}
      {...props}
    >
      <span className="grid items-center justify-items-center *:col-start-1 *:row-start-1">
        {[...reserved].map(([text, withIcon]) => (
          <span
            aria-hidden="true"
            className={cn(
              "invisible h-0 overflow-hidden before:content-[attr(data-label)]",
              withIcon && "pl-6",
            )}
            data-label={text}
            key={text}
          />
        ))}
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "t-icon-swap shrink-0",
              !idleIcon && status === "idle" ? "hidden!" : "inline-grid size-4",
            )}
            data-state={STATUS_TO_ICON_KEY[status]}
          >
            <span className="t-icon" data-icon="a">
              {idleIcon}
            </span>
            <span className="t-icon" data-icon="b">
              <svg
                className="t-spinner size-3.5"
                fill="none"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <circle
                  cx="8"
                  cy="8"
                  r="6"
                  stroke="currentColor"
                  strokeOpacity="0.28"
                  strokeWidth="2"
                />
                <path
                  d="M14 8a6 6 0 0 0-6-6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2"
                />
              </svg>
            </span>
            <span className="t-icon" data-icon="c">
              <span
                className="t-success-check size-4"
                data-state={status === "success" ? "in" : "out"}
              >
                <svg fill="none" height="16" viewBox="0 0 16 16" width="16" aria-hidden="true">
                  <path
                    d="M3 8.5L6.5 12L13 4.5"
                    ref={checkPathRef}
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </span>
            </span>
            <span className="t-icon" data-icon="d">
              <svg fill="none" height="16" viewBox="0 0 16 16" width="16" aria-hidden="true">
                <path
                  d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2"
                />
              </svg>
            </span>
          </span>
          <span className="transition-opacity duration-[var(--duration-quick)] ease-[var(--ease-in-out)]">
            {label}
          </span>
        </span>
      </span>
    </Button>
  )
}

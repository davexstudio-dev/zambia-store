"use client"

import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { Button } from "@/components/atoms/button"
import { AdminLoginForm } from "@/components/organisms/admin-login-form"
import { useHydrated } from "@/lib/use-hydrated"
import { cn } from "@/lib/utils"

export type LoginModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  description?: string
  demoMode?: boolean
  onSuccess?: () => void
}

/**
 * Modal de connexion animé avec les classes `t-modal` / `t-modal-backdrop`
 * de `transitions-dev` (ouverture 250ms, fermeture 150ms, échelle 0.96 -> 1).
 */
export function LoginModal({
  open,
  onOpenChange,
  title = "Connexion administrateur",
  description = "Accès réservé au compte autorisé (Supabase Auth).",
  demoMode = false,
  onSuccess,
}: LoginModalProps) {
  const hydrated = useHydrated()
  const titleId = useId()
  const descId = useId()
  const closeTimerRef = useRef<number | null>(null)
  const [phase, setPhase] = useState<"closed" | "open" | "closing">(open ? "open" : "closed")

  useEffect(() => {
    if (open) {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
        closeTimerRef.current = null
      }
      setPhase("open")
      return
    }
    setPhase((prev) => {
      if (prev === "closed") return "closed"
      return "closing"
    })
    const closeMs =
      Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--modal-close-dur"),
      ) || 150
    closeTimerRef.current = window.setTimeout(() => {
      setPhase("closed")
      closeTimerRef.current = null
    }, closeMs)
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onOpenChange(false)
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [open, onOpenChange])

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    }
  }, [])

  if (!hydrated || phase === "closed") return null

  const stateClass = phase === "open" ? "is-open" : "is-closing"

  return createPortal(
    <div
      className={cn(
        "t-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4",
        stateClass,
      )}
    >
      <button
        aria-label="Fermer la fenêtre de connexion"
        className="fixed inset-0 cursor-default bg-foreground/45 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
        tabIndex={-1}
        type="button"
      />
      <div
        aria-describedby={descId}
        aria-labelledby={titleId}
        aria-modal="true"
        className={cn(
          "t-modal relative z-10 w-full max-w-md border border-border bg-background p-6 shadow-xl",
          stateClass,
        )}
        role="dialog"
      >
        <Button
          aria-label="Fermer la fenêtre de connexion"
          className="absolute top-3 right-3 min-h-10 min-w-10"
          onClick={() => onOpenChange(false)}
          size="icon"
          type="button"
          variant="ghost"
        >
          <HugeiconsIcon
            aria-hidden="true"
            className="size-4"
            icon={Cancel01Icon}
            strokeWidth={2}
          />
        </Button>

        <div className="mb-5 pr-10">
          <h2 className="text-xl font-bold tracking-tight" id={titleId}>
            {title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground" id={descId}>
            {description}
          </p>
          {demoMode && (
            <p className="mt-2 border border-dashed border-foreground/40 bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground">
              Mode démo : saisissez n&apos;importe quel e-mail valide et un mot de passe (≥ 4 car.).
            </p>
          )}
        </div>

        <AdminLoginForm
          demoMode={demoMode}
          embedded
          idPrefix={`login-modal-${titleId}`}
          onSuccess={() => {
            onSuccess?.()
            onOpenChange(false)
          }}
        />
      </div>
    </div>,
    document.body,
  )
}

"use client"

import { Dialog } from "@base-ui/react/dialog"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { ReactElement, ReactNode } from "react"

import { Button } from "@/components/atoms/button"
import { BrandLogo } from "@/components/molecules/brand"
import type { Locale } from "@/lib/i18n/config"
import { cn } from "@/lib/utils"

const SIDES = {
  center:
    "t-modal inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md border-2",
  right: "t-drawer inset-y-0 right-0 w-full sm:max-w-md sm:border-l-2",
  left: "t-drawer inset-y-0 left-0 w-72 max-w-full border-r-2",
  bottom: "t-drawer inset-x-0 bottom-0 max-h-[85dvh] border-t-2",
}

export type ModalProps = {
  title: string
  description?: ReactNode
  /** Logo de l'en-tête ; celui de ZAMBIA STORE par défaut. */
  logo?: ReactNode
  /** Fenêtre centrée, ou tiroir collé à un bord. */
  side?: keyof typeof SIDES
  locale?: Locale
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Bouton d'ouverture, si le modal gère lui-même son état. */
  trigger?: ReactElement
  /** Zone fixe sous le contenu défilant. */
  footer?: ReactNode
  initialFocus?: Dialog.Popup.Props["initialFocus"]
  className?: string
  children: ReactNode
}

/**
 * Modal commun du site : logo et titre en en-tête, contenu défilant, pied facultatif.
 * Le Dialog de Base UI garde et rend le focus, bloque le défilement du fond et ferme sur Échap
 * ou sur un clic à côté.
 */
export function Modal({
  title,
  description,
  logo = <BrandLogo />,
  side = "center",
  locale = "fr",
  open,
  onOpenChange,
  trigger,
  footer,
  initialFocus,
  className,
  children,
}: ModalProps) {
  return (
    <Dialog.Root onOpenChange={(next) => onOpenChange?.(next)} open={open}>
      {trigger && <Dialog.Trigger render={trigger} />}
      <Dialog.Portal>
        <Dialog.Backdrop className="t-modal-backdrop fixed inset-0 z-50 bg-foreground/45 backdrop-blur-[2px]" />
        <Dialog.Popup
          aria-modal="true"
          className={cn(
            "fixed z-50 flex flex-col border-foreground bg-background text-foreground outline-none",
            SIDES[side],
            className,
          )}
          data-side={side}
          initialFocus={initialFocus}
        >
          <header className="shrink-0 border-b border-border">
            <div className="flex min-h-14 items-center justify-between gap-3 pr-2 pl-4 sm:pl-6">
              {logo}
              <Dialog.Close
                render={
                  <Button
                    aria-label={locale === "en" ? "Close" : "Fermer"}
                    className="size-11"
                    size="icon"
                    variant="ghost"
                  />
                }
              >
                <HugeiconsIcon
                  aria-hidden="true"
                  className="size-5"
                  icon={Cancel01Icon}
                  strokeWidth={2}
                />
              </Dialog.Close>
            </div>
            <div className="px-4 pb-4 sm:px-6">
              <Dialog.Title className="text-2xl font-bold tracking-tight text-balance">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-base">{description}</Dialog.Description>
              )}
            </div>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
            {children}
          </div>
          {footer && (
            <footer className="shrink-0 border-t border-border px-4 py-4 sm:px-6">{footer}</footer>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

"use client"

import { Dialog } from "@base-ui/react/dialog"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId } from "react"

import { Button } from "@/components/atoms/button"
import { AdminLoginForm } from "@/components/organisms/admin-login-form"

export type LoginModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  description?: string
  demoMode?: boolean
  onSuccess?: () => void
}

/**
 * Modal de connexion. Le Dialog de Base UI garde le focus dans la fenêtre, le rend à la fermeture
 * et gère Échap ; `t-modal` et `t-modal-backdrop` portent l'animation.
 */
export function LoginModal({
  open,
  onOpenChange,
  title = "Connexion administrateur",
  description = "Accès réservé au compte autorisé.",
  demoMode = false,
  onSuccess,
}: LoginModalProps) {
  const id = useId()

  return (
    <Dialog.Root onOpenChange={(next) => onOpenChange(next)} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop className="t-modal-backdrop fixed inset-0 z-50 bg-foreground/45 backdrop-blur-[2px]" />
        <Dialog.Popup className="t-modal fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto border-2 border-foreground bg-background p-6 outline-none sm:p-8">
          <div className="mb-6 pr-10">
            <Dialog.Title className="text-2xl font-bold tracking-tight text-balance">
              {title}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-base">{description}</Dialog.Description>
            {demoMode && (
              <p className="mt-2 border border-dashed border-foreground/40 bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground">
                Mode démo : saisissez n&apos;importe quel e-mail valide et un mot de passe (≥ 4
                car.).
              </p>
            )}
          </div>

          <AdminLoginForm
            demoMode={demoMode}
            embedded
            idPrefix={`login-modal-${id}`}
            onSuccess={() => {
              onSuccess?.()
              onOpenChange(false)
            }}
          />

          {/* Placé après le formulaire : le premier champ reçoit le focus à l'ouverture. */}
          <Dialog.Close
            render={
              <Button
                aria-label="Fermer la fenêtre de connexion"
                className="absolute top-3 right-3 size-11"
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
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

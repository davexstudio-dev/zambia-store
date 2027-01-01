"use client"

import { useId } from "react"

import { Modal } from "@/components/molecules/modal"
import { AdminLoginForm } from "@/components/organisms/admin-login-form"

export type LoginModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  description?: string
  demoMode?: boolean
  onSuccess?: () => void
}

/** Modal de connexion : le premier champ reçoit le focus, sauf au doigt (clavier virtuel). */
export function LoginModal({
  open,
  onOpenChange,
  title = "Connexion administrateur",
  description = "Accès réservé au compte autorisé.",
  demoMode = false,
  onSuccess,
}: LoginModalProps) {
  const idPrefix = `login-modal-${useId()}`

  return (
    <Modal
      description={description}
      initialFocus={(type) =>
        type === "touch" ? true : document.getElementById(`${idPrefix}-email`)
      }
      onOpenChange={onOpenChange}
      open={open}
      title={title}
    >
      {demoMode && (
        <p className="mb-5 border border-dashed border-foreground/40 bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground">
          Mode démo : saisissez n&apos;importe quel e-mail valide et un mot de passe (≥ 4 car.).
        </p>
      )}
      <AdminLoginForm
        demoMode={demoMode}
        embedded
        idPrefix={idPrefix}
        onSuccess={() => {
          onSuccess?.()
          onOpenChange(false)
        }}
      />
    </Modal>
  )
}

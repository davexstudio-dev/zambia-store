"use client"

import { Login01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { ActionButton } from "@/components/molecules/action-button"
import { LoginModal } from "@/components/organisms/login-modal"
import { useActionStatus } from "@/lib/use-action-status"

/** États du bouton retenu (option B, « Console compacte »), pour /design-system. */
export function ButtonShowcase() {
  const [loginOpen, setLoginOpen] = useState(false)
  const demo = useActionStatus()

  function replay(outcome: "success" | "error") {
    demo.set("loading")
    window.setTimeout(() => demo.set(outcome), 850)
  }

  const cells: readonly { label: string; node: React.ReactNode }[] = [
    { label: "Primaire", node: <Button size="touch">Commander</Button> },
    {
      label: "Secondaire",
      node: (
        <Button size="touch-sm" variant="outline">
          Changer de commande
        </Button>
      ),
    },
    {
      label: "Désactivé",
      node: (
        <Button disabled size="touch">
          Rupture de stock
        </Button>
      ),
    },
    {
      label: "Chargement",
      node: (
        <ActionButton
          idleLabel="Sauvegarder"
          loadingLabel="Enregistrement…"
          size="touch"
          status="loading"
        />
      ),
    },
    {
      label: "Succès",
      node: (
        <ActionButton idleLabel="Valider" size="touch" status="success" successLabel="Validée" />
      ),
    },
    {
      label: "Erreur",
      node: <ActionButton errorLabel="Réessayer" idleLabel="Tester" size="touch" status="error" />,
    },
  ]

  return (
    <div className="w-full space-y-6">
      <dl className="grid border-t border-l border-border sm:grid-cols-2 lg:grid-cols-3">
        {cells.map((cell) => (
          <div
            className="flex flex-col items-start gap-4 border-r border-b border-border p-5"
            key={cell.label}
          >
            <dt className="text-sm font-semibold">{cell.label}</dt>
            <dd>{cell.node}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-4">
        <ActionButton
          errorLabel="Réessayer"
          idleLabel="Rejouer un succès"
          loadingLabel="Envoi…"
          onClick={() => replay("success")}
          size="touch"
          status={demo.status}
          successLabel="Envoyée"
        />
        <Button
          disabled={demo.locked}
          onClick={() => replay("error")}
          size="touch-sm"
          variant="outline"
        >
          Rejouer une erreur
        </Button>
        <Button onClick={() => setLoginOpen(true)} size="touch-sm" variant="outline">
          <HugeiconsIcon aria-hidden="true" icon={Login01Icon} strokeWidth={2} />
          Ouvrir la connexion
        </Button>
      </div>
      <LoginModal
        demoMode
        description="Aperçu du modal de connexion. Aucune requête n'est envoyée."
        onOpenChange={setLoginOpen}
        open={loginOpen}
        title="Connexion (aperçu)"
      />
    </div>
  )
}

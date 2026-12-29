import type { Metadata } from "next"

import { AdminPaymentPanel } from "@/components/organisms/admin-payment-panel"
import { AdminSettingsPanel } from "@/components/organisms/admin-settings-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Paramètres — Administration",
  robots: { index: false, follow: false },
}

export default function AdminSettingsPage() {
  return (
    <AppShell pathname="/admin/parametres">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Paramètres métier</h1>
        <p className="text-sm text-muted-foreground">
          Délais des commandes et coordonnées de paiement. Les secrets du serveur ne se modifient
          pas ici.
        </p>
        <AdminSettingsPanel />
        <AdminPaymentPanel />
      </div>
    </AppShell>
  )
}

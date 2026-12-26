import type { Metadata } from "next"

import { AdminSavPanel } from "@/components/organisms/admin-sav-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "SAV — Administration",
  robots: { index: false, follow: false },
}

export default function AdminSavPage() {
  return (
    <AppShell pathname="/admin/sav">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Demandes SAV</h1>
        <p className="text-sm text-muted-foreground">
          Répondez aux échanges clientes et faites évoluer le statut des demandes.
        </p>
        <AdminSavPanel />
      </div>
    </AppShell>
  )
}

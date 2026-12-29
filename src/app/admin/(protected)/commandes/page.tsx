import type { Metadata } from "next"

import { AdminOrdersPanel } from "@/components/organisms/admin-orders-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Commandes — Administration",
  robots: { index: false, follow: false },
}

export default function AdminOrdersPage() {
  return (
    <AppShell pathname="/admin/commandes">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Commandes</h1>
        <p className="text-sm text-muted-foreground">
          Plus anciennes d&apos;abord. Examinez les preuves, faites avancer les statuts et régénérez
          un code de suivi si nécessaire.
        </p>
        <AdminOrdersPanel />
      </div>
    </AppShell>
  )
}

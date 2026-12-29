import type { Metadata } from "next"

import { AdminDashboardPanel } from "@/components/organisms/admin-dashboard-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
}

export default function Admin() {
  return (
    <AppShell pathname="/admin">
      <h1 className="text-2xl font-bold">Administration</h1>
      <p className="text-muted-foreground text-sm">Compteurs lus dans la base du site.</p>
      <AdminDashboardPanel />
    </AppShell>
  )
}

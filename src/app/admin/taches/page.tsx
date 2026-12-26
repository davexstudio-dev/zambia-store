import type { Metadata } from "next"

import { AdminJobsPanel } from "@/components/organisms/admin-jobs-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Tâches — Administration",
  robots: { index: false, follow: false },
}

export default function AdminJobsPage() {
  return (
    <AppShell pathname="/admin/taches">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">File de tâches</h1>
        <p className="text-sm text-muted-foreground">
          Suivez les expirations, anonymisations et publications sociales simulées.
        </p>
        <AdminJobsPanel />
      </div>
    </AppShell>
  )
}

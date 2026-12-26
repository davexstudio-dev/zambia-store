import type { Metadata } from "next"

import { AdminColorsPanel } from "@/components/organisms/admin-colors-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Couleurs — Administration",
  robots: { index: false, follow: false },
}

export default function AdminColorsPage() {
  return (
    <AppShell pathname="/admin/couleurs">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Couleurs et appellations</h1>
        <p className="text-sm text-muted-foreground">
          Seules les appellations validées sont affichées aux clientes dans la langue
          correspondante.
        </p>
        <AdminColorsPanel />
      </div>
    </AppShell>
  )
}

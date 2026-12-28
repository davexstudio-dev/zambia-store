import type { Metadata } from "next"

import { AdminSurveyPanel } from "@/components/organisms/admin-survey-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Étude de consommation — Administration",
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <AppShell pathname="/admin/etude">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold">Étude de consommation</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Réponses facultatives regroupées par occasion.
        </p>
        <AdminSurveyPanel />
      </div>
    </AppShell>
  )
}

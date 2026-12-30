import type { Metadata } from "next"

import { AdminSocialPanel } from "@/components/organisms/admin-social-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Publications sociales — Administration",
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <AppShell pathname="/admin/publications">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Publications sociales</h1>
        <p className="text-sm text-muted-foreground">Préparez un message et sa date.</p>
        <AdminSocialPanel />
      </div>
    </AppShell>
  )
}

import type { Metadata } from "next"

import { TransparencyBadge } from "@/components/atoms/transparency-badge"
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
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold">Publications sociales</h1>
          <TransparencyBadge mode="simulated" />
        </div>
        <p className="text-sm text-muted-foreground">
          Préparez un message et sa date. Aucun réseau social n&apos;est contacté.
        </p>
        <AdminSocialPanel />
      </div>
    </AppShell>
  )
}

import type { Metadata } from "next"

import { AdminEmailsPanel } from "@/components/organisms/admin-emails-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "E-mails — Administration",
  robots: { index: false, follow: false },
}

export default function AdminEmailsPage() {
  return (
    <AppShell pathname="/admin/emails">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Notifications e-mail</h1>
        <p className="text-sm text-muted-foreground">
          Les adresses sont masquées et aucun code de suivi secret n&apos;apparaît dans les
          messages.
        </p>
        <AdminEmailsPanel />
      </div>
    </AppShell>
  )
}

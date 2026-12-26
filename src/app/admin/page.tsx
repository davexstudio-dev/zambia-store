import type { Metadata } from "next"

import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { Dashboard } from "@/components/organisms/dashboard"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
}

export default function Admin() {
  return (
    <AppShell pathname="/admin">
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold">Administration</h1>
        <TransparencyBadge />
      </div>
      <p className="text-muted-foreground text-sm">
        Chiffres fictifs. L&apos;authentification sera ajoutée à l&apos;étape suivante.
      </p>
      <Dashboard />
    </AppShell>
  )
}

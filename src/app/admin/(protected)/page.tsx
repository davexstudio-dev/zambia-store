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
        Tableau de bord de démonstration : les chiffres et graphiques sont fictifs. La gestion
        réelle se fait dans les rubriques Commandes, Produits, Couleurs, SAV et Étude.
      </p>
      <Dashboard />
    </AppShell>
  )
}

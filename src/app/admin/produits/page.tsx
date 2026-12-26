import type { Metadata } from "next"

import { AdminProductsPanel } from "@/components/organisms/admin-products-panel"
import { AppShell } from "@/components/templates/app-shell"

export const metadata: Metadata = {
  title: "Produits — Administration",
  robots: { index: false, follow: false },
}

export default function AdminProductsPage() {
  return (
    <AppShell pathname="/admin/produits">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Produits du catalogue</h1>
        <p className="text-sm text-muted-foreground">
          Publiez ou dépubliez les modèles visibles par les clientes. Les produits de démonstration
          portent le badge DÉMO.
        </p>
        <AdminProductsPanel />
      </div>
    </AppShell>
  )
}

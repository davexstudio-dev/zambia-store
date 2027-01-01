"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { AdminProductForm } from "@/components/organisms/admin-product-form"
import { loadErrorMessage } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"
import type { AdminProduct } from "@/modules/catalog/domain"

export function AdminProductsPanel() {
  const [actionError, setError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const list = useQuery(orpc.catalog.adminList.queryOptions())
  const products: AdminProduct[] = list.data ?? []
  const loading = list.isPending
  const error = actionError ?? loadErrorMessage(list.error, "les produits", "des produits")
  // The public catalogue changes too: invalidate the whole domain.
  const loadProducts = () => queryClient.invalidateQueries({ queryKey: orpc.catalog.key() })
  const publish = useMutation(orpc.catalog.adminSetPublished.mutationOptions())

  async function togglePublished(id: string, published: boolean) {
    setError(null)
    try {
      await publish.mutateAsync({ id, published })
      await loadProducts()
    } catch {
      setError("Impossible de modifier la publication du produit.")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <details className="rounded-sm border border-border p-3">
        <summary className="flex min-h-11 cursor-pointer items-center font-medium">
          Nouveau produit
        </summary>
        <AdminProductForm onSaved={() => void loadProducts()} />
      </details>
      {loading && products.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : products.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Aucun produit. Exécutez pnpm db:seed pour charger le catalogue de démonstration.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {products.map((product) => (
            <Card key={product.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">{product.nameFr}</CardTitle>
                  {product.isDemo && <TransparencyBadge />}
                  <Badge variant="secondary">{product.isPublished ? "Publié" : "Brouillon"}</Badge>
                </div>
                <CardDescription>
                  {product.category} — <PriceFcfa amount={product.basePriceFcfa} />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  className="min-h-11"
                  onClick={() => void togglePublished(product.id, !product.isPublished)}
                  size="sm"
                  type="button"
                  variant={product.isPublished ? "outline" : "default"}
                >
                  {product.isPublished ? "Dépublier" : "Publier"}
                </Button>
                <details className="mt-2">
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
                    Modifier {product.nameFr}
                  </summary>
                  <AdminProductForm onSaved={() => void loadProducts()} product={product} />
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

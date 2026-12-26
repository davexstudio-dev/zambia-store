"use client"

import { useCallback, useEffect, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import type { AdminProduct } from "@/modules/catalog/domain"

export function AdminProductsPanel() {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/rpc/catalog/adminList", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: undefined }),
      })
      if (!response.ok) {
        setError("Impossible de charger les produits (session ou base non configurée).")
        return
      }
      const data = (await response.json()) as { json?: AdminProduct[] }
      setProducts(data.json ?? [])
    } catch {
      setError("Erreur réseau lors du chargement des produits.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadProducts()
  }, [loadProducts])

  async function togglePublished(id: string, published: boolean) {
    setError(null)
    const response = await fetch("/rpc/catalog/adminSetPublished", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { id, published } }),
    })
    if (!response.ok) {
      setError("Impossible de modifier la publication du produit.")
      return
    }
    await loadProducts()
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {loading ? (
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
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

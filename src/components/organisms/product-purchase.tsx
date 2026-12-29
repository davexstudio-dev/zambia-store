"use client"

import { useMemo, useState } from "react"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { ColorPicker } from "@/components/molecules/color-picker"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import {
  type ConfiguredCartLine,
  ProductConfigurator,
  type ProductConfiguratorProps,
  resolveColorId,
} from "@/components/organisms/product-configurator"
import { readConsent } from "@/lib/consent"
import { calculateLinePrice, calculateOrderTotal, offersColor } from "@/modules/catalog/domain"
import { useCartStore } from "@/stores/cart-store"

const COPY = {
  fr: {
    standardTab: "Standard",
    bulkTab: "Commande groupée",
    cut: "Coupe",
    material: "Matière",
    qty: "Quantité",
    matrixHint: "Indiquez la quantité souhaitée par taille pour la couleur sélectionnée :",
    pieces: "pièce(s)",
    addBatch: "Ajouter la commande groupée",
  },
  en: {
    standardTab: "Standard",
    bulkTab: "Group order",
    cut: "Cut",
    material: "Material",
    qty: "Quantity",
    matrixHint: "Enter the quantity for each size in the selected colour:",
    pieces: "piece(s)",
    addBatch: "Add group order",
  },
}

/**
 * Fiche produit retenue : structure A (standard avec steppers et sticky bar basse)
 * + onglet direct « Commande groupée » issu de D (matrice tailles × quantités).
 */
export function ProductPurchase({
  product,
  colors: palette,
  initialColorId,
  locale,
}: Omit<ProductConfiguratorProps, "onAddLines">) {
  const t = COPY[locale]
  const colors = palette.filter((color) => offersColor(product, color.id))
  const addItems = useCartStore((state) => state.addItems)
  const openCart = useCartStore((state) => state.setDrawerOpen)
  const [tab, setTab] = useState<"standard" | "bulk">("standard")

  // Bulk matrix state
  const [colorId, setColorId] = useState<string | null>(resolveColorId(colors, initialColorId))
  const [materialId, setMaterialId] = useState<string>(product.materials[0]?.id ?? "")
  const [styleId, setStyleId] = useState<string>(product.styles[0]?.id ?? "")
  const [matrix, setMatrix] = useState<Record<string, number>>({})

  const activeColor = colors.find((c) => c.id === colorId) ?? colors[0]

  const bulkLines = useMemo(
    () =>
      Object.entries(matrix)
        .filter(([, qty]) => qty > 0)
        .map(([size, quantity]) => ({ materialId, styleId, size, quantity })),
    [materialId, matrix, styleId],
  )

  const bulkTotal = useMemo(() => {
    if (bulkLines.length === 0) return { totalQuantity: 0, totalFcfa: 0 }
    try {
      return calculateOrderTotal(product, bulkLines)
    } catch {
      return { totalQuantity: 0, totalFcfa: 0 }
    }
  }, [bulkLines, product])

  function handleAdd(lines: ConfiguredCartLine[]) {
    // Without consent nothing is added: the drawer explains why and offers to accept.
    if (readConsent() !== "granted") return openCart(true)
    addItems(
      lines.map((line) => {
        const material = product.materials.find((m) => m.id === line.materialId)
        const style = product.styles.find((s) => s.id === line.styleId)
        return {
          ...line,
          productName: product.name,
          materialLabel: (locale === "en" ? material?.labelEn : material?.labelFr) ?? "",
          styleLabel: (locale === "en" ? style?.labelEn : style?.labelFr) ?? "",
        }
      }),
    )
    openCart(true)
  }

  function handleAddMatrix() {
    if (bulkLines.length === 0) return
    const lines: ConfiguredCartLine[] = bulkLines.map((line) => ({
      productId: product.id,
      colorId: activeColor?.id ?? null,
      colorLabel: activeColor?.label ?? "Standard",
      materialId,
      styleId,
      size: line.size,
      quantity: line.quantity,
      unitPriceFcfa: calculateLinePrice(product, line).unitPriceFcfa,
    }))
    handleAdd(lines)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3" role="tablist">
        <Button
          aria-selected={tab === "standard"}
          className="min-h-11"
          onClick={() => setTab("standard")}
          role="tab"
          size="sm"
          type="button"
          variant={tab === "standard" ? "selected" : "outline"}
        >
          {t.standardTab}
        </Button>
        <Button
          aria-selected={tab === "bulk"}
          className="min-h-11"
          onClick={() => setTab("bulk")}
          role="tab"
          size="sm"
          type="button"
          variant={tab === "bulk" ? "selected" : "outline"}
        >
          {t.bulkTab}
        </Button>
      </div>

      {tab === "standard" ? (
        <ProductConfigurator
          colors={colors}
          initialColorId={initialColorId}
          locale={locale}
          onAddLines={handleAdd}
          product={product}
        />
      ) : (
        <div className="grid gap-6 pb-20 lg:grid-cols-12">
          <div className="flex h-60 items-center justify-center rounded-sm border border-border bg-muted/40 p-4 lg:col-span-4">
            <TeeSilhouetteSvg
              hex={activeColor?.hex ?? "currentColor"}
              materialId={materialId}
              styleId={styleId}
            />
          </div>
          <div className="space-y-4 lg:col-span-8">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{product.name}</h1>
            <ColorPicker
              colors={colors}
              locale={locale}
              onChange={setColorId}
              value={activeColor?.id ?? null}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="bulk-cut-select">
                {t.cut}
                <select
                  className="min-h-11 rounded-sm border border-input bg-background px-3 text-base"
                  id="bulk-cut-select"
                  onChange={(e) => setStyleId(e.target.value)}
                  value={styleId}
                >
                  {product.styles.map((s) => (
                    <option key={s.id} value={s.id}>
                      {locale === "en" ? s.labelEn : s.labelFr}
                    </option>
                  ))}
                </select>
              </label>
              <label
                className="flex flex-col gap-1 text-sm font-medium"
                htmlFor="bulk-material-select"
              >
                {t.material}
                <select
                  className="min-h-11 rounded-sm border border-input bg-background px-3 text-base"
                  id="bulk-material-select"
                  onChange={(e) => setMaterialId(e.target.value)}
                  value={materialId}
                >
                  {product.materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {locale === "en" ? m.labelEn : m.labelFr}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="text-xs text-muted-foreground">{t.matrixHint}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {product.sizes.map((s) => (
                <label
                  className="flex flex-col items-center gap-1 rounded-sm border border-border p-2 text-xs font-bold"
                  htmlFor={`matrix-qty-${s}`}
                  key={s}
                >
                  <span>{s}</span>
                  <Input
                    aria-label={`${t.qty} ${s}`}
                    className="min-h-10 w-full text-center text-base tabular-nums"
                    id={`matrix-qty-${s}`}
                    min={0}
                    onChange={(e) =>
                      setMatrix((prev) => ({
                        ...prev,
                        [s]: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                      }))
                    }
                    type="number"
                    value={matrix[s] ?? 0}
                  />
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {bulkTotal.totalQuantity} {t.pieces}
                </p>
                <p className="text-2xl font-bold">
                  <PriceFcfa amount={bulkTotal.totalFcfa} />
                </p>
              </div>
              <Button
                className="min-h-12 bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90"
                disabled={bulkTotal.totalQuantity === 0}
                onClick={handleAddMatrix}
                type="button"
              >
                {t.addBatch}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

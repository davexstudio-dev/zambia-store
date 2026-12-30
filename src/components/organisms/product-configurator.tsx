"use client"

import { useMemo, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { ColorPicker } from "@/components/molecules/color-picker"
import { Modal } from "@/components/molecules/modal"
import { ProductViewerToggle } from "@/components/molecules/product-viewer-toggle"
import type { Locale } from "@/lib/i18n/config"
import { cn } from "@/lib/utils"
import {
  calculateLinePrice,
  calculateOrderTotal,
  materialGsm,
  offersColor,
  PricingError,
  type PublicProductDetail,
} from "@/modules/catalog/domain"
import type { PublicColor } from "@/modules/colors/domain"
import { MAX_ORDER_LINES } from "@/modules/orders/domain"

const COPY = {
  fr: {
    invalidCombo: "Cette combinaison matière, style et taille n'est pas disponible.",
    invalidQuantity: "La quantité doit être un entier positif.",
    added: "Ajouté au panier. Choisissez une autre taille pour continuer.",
    bulkAdded: "pièce(s) ajoutée(s) en commande groupée.",
    material: "Matière",
    style: "Coupe",
    size: "Taille",
    quantity: "Quantité",
    bulk: "Commande groupée",
    bulkHint: "Chaque ligne a sa couleur, sa matière, sa coupe, sa taille et sa quantité validées.",
    line: "Ligne",
    colorLine: "Couleur ligne",
    materialLine: "Matière ligne",
    styleLine: "Coupe ligne",
    removeLine: "Supprimer la ligne",
    remove: "Supprimer",
    emptyBulk: "Le lot est vide. Ajoutez une ligne pour commander.",
    sizeLine: "Taille ligne",
    quantityLine: "Quantité ligne",
    addLine: "Ajouter une ligne",
    bulkTotal: "Total cumulé",
    addBulk: "Ajouter le lot au panier",
    total: "Prix total FCFA",
    add: "Ajouter au panier",
  },
  en: {
    invalidCombo: "This material, cut and size combination is not available.",
    invalidQuantity: "Quantity must be a positive whole number.",
    added: "Added to the cart. Pick another size to keep going.",
    bulkAdded: "piece(s) added as a group order.",
    material: "Material",
    style: "Cut",
    size: "Size",
    quantity: "Quantity",
    bulk: "Group order",
    bulkHint: "Each line has its own validated colour, material, cut, size and quantity.",
    line: "Line",
    colorLine: "Colour, line",
    materialLine: "Material, line",
    styleLine: "Cut, line",
    removeLine: "Remove line",
    remove: "Remove",
    emptyBulk: "The batch is empty. Add a line to order.",
    sizeLine: "Size, line",
    quantityLine: "Quantity, line",
    addLine: "Add a line",
    bulkTotal: "Running total",
    addBulk: "Add the batch to the cart",
    total: "Total price FCFA",
    add: "Add to cart",
  },
}

export type ConfiguredCartLine = {
  productId: string
  colorId: string | null
  colorLabel: string
  materialId: string
  styleId: string
  size: string
  quantity: number
  unitPriceFcfa: number
}

type BulkLine = {
  id: string
  colorId: string | null
  materialId: string
  styleId: string
  size: string
  quantity: number
}

export type ProductConfiguratorProps = {
  product: PublicProductDetail
  colors: readonly PublicColor[]
  /** Couleur demandée par l'adresse ; la première couleur la remplace si elle n'existe pas. */
  initialColorId?: string
  locale: Locale
  onAddLines?: (lines: ConfiguredCartLine[]) => void
}

/** Couleur présélectionnée : celle demandée si elle est proposée, sinon la première. */
export function resolveColorId(colors: readonly PublicColor[], requested?: string): string | null {
  return (colors.find((color) => color.id === requested) ?? colors[0])?.id ?? null
}

/**
 * Configurateur à deux vitesses :
 * - mode standard (défaut) avec barre sticky basse « Prix total FCFA » + « Ajouter au panier »
 * - mode « Commande groupée » dans un tiroir bas pour ajouter plusieurs lignes.
 */
export function ProductConfigurator({
  product,
  colors: palette,
  initialColorId,
  locale,
  onAddLines,
}: ProductConfiguratorProps) {
  const t = COPY[locale]
  const colors = palette.filter((color) => offersColor(product, color.id))
  const defaultColorId = resolveColorId(colors, initialColorId)
  const [selectedColorId, setSelectedColorId] = useState<string | null>(defaultColorId)
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    product.materials[0]?.id ?? "",
  )
  const [selectedStyleId, setSelectedStyleId] = useState<string>(product.styles[0]?.id ?? "")
  const [selectedSize, setSelectedSize] = useState<string>(
    product.allowedCombinations[0]?.size ?? product.sizes[0] ?? "",
  )
  const [quantity, setQuantity] = useState<number>(1)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [bulkOpen, setBulkOpen] = useState(false)
  // Identifiants jamais réutilisés : supprimer puis ajouter ne doit pas confondre deux lignes.
  const lineCount = useRef(1)
  const newLine = (id: number): BulkLine => ({
    id: `line-${id}`,
    colorId: defaultColorId,
    materialId: product.allowedCombinations[0]?.materialId ?? product.materials[0]?.id ?? "",
    styleId: product.allowedCombinations[0]?.styleId ?? product.styles[0]?.id ?? "",
    size: product.allowedCombinations[0]?.size ?? product.sizes[0] ?? "",
    quantity: 1,
  })
  const [bulkLines, setBulkLines] = useState<BulkLine[]>(() => [newLine(1)])
  const updateLine = (id: string, patch: Partial<BulkLine>) =>
    setBulkLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)))

  const selectedColor = colors.find((c) => c.id === selectedColorId) ?? colors[0]

  const standardPricing = useMemo(() => {
    try {
      const result = calculateLinePrice(product, {
        materialId: selectedMaterialId,
        styleId: selectedStyleId,
        size: selectedSize,
        quantity,
      })
      return { ok: true as const, ...result }
    } catch (error) {
      return {
        ok: false as const,
        message:
          error instanceof PricingError && error.code === "INVALID_QUANTITY"
            ? t.invalidQuantity
            : t.invalidCombo,
      }
    }
  }, [product, selectedMaterialId, selectedStyleId, selectedSize, quantity, t])

  const bulkPricing = useMemo(() => {
    try {
      const result = calculateOrderTotal(product, bulkLines)
      return { ok: true as const, ...result }
    } catch (error) {
      return {
        ok: false as const,
        message:
          error instanceof PricingError && error.code === "INVALID_QUANTITY"
            ? t.invalidQuantity
            : t.invalidCombo,
      }
    }
  }, [product, bulkLines, t])

  function handleStandardAdd() {
    if (!standardPricing.ok) return
    onAddLines?.([
      {
        productId: product.id,
        colorId: selectedColor?.id ?? null,
        colorLabel: selectedColor?.label ?? "Standard",
        materialId: selectedMaterialId,
        styleId: selectedStyleId,
        size: selectedSize,
        quantity,
        unitPriceFcfa: standardPricing.unitPriceFcfa,
      },
    ])
    setFeedback(t.added)
  }

  function handleBulkAdd() {
    if (!bulkPricing.ok || bulkLines.length === 0) return
    const lines: ConfiguredCartLine[] = bulkLines.map(({ id: _, ...line }) => ({
      ...line,
      productId: product.id,
      colorLabel: colors.find((c) => c.id === line.colorId)?.label ?? "Standard",
      unitPriceFcfa: calculateLinePrice(product, line).unitPriceFcfa,
    }))
    onAddLines?.(lines)
    setBulkOpen(false)
    setFeedback(`${bulkPricing.totalQuantity} ${t.bulkAdded}`)
  }

  return (
    <div className="flex flex-col gap-6 pb-24">
      <div className="grid gap-6 lg:grid-cols-2">
        <ProductViewerToggle
          gsm={materialGsm(product.materials.find((m) => m.id === selectedMaterialId))}
          hex={selectedColor?.hex ?? "gray"}
          label={selectedColor?.label ?? product.name}
          locale={locale}
          materialId={selectedMaterialId}
          photos={product.photos}
          styleId={selectedStyleId}
        />

        <div className="flex flex-col gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{product.name}</h1>
              {product.isDemo && <TransparencyBadge />}
            </div>
            <p className="text-2xl font-bold text-foreground">
              <PriceFcfa
                amount={standardPricing.ok ? standardPricing.unitPriceFcfa : product.basePriceFcfa}
              />
            </p>
            <p className="text-sm text-muted-foreground">{product.description}</p>
          </div>

          <ColorPicker
            colors={colors}
            locale={locale}
            onChange={setSelectedColorId}
            value={selectedColor?.id ?? null}
          />

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">{t.material}</legend>
            <div className="flex flex-wrap gap-2">
              {product.materials.map((m) => {
                const active = m.id === selectedMaterialId
                return (
                  <button
                    aria-pressed={active}
                    className={cn(
                      "min-h-11 rounded-sm border border-border bg-background px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active && "border-2 border-accent-ink bg-accent",
                    )}
                    key={m.id}
                    onClick={() => setSelectedMaterialId(m.id)}
                    type="button"
                  >
                    {locale === "en" ? m.labelEn : m.labelFr}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">{t.style}</legend>
            <div className="flex flex-wrap gap-2">
              {product.styles.map((s) => {
                const active = s.id === selectedStyleId
                return (
                  <button
                    aria-pressed={active}
                    className={cn(
                      "min-h-11 rounded-sm border border-border bg-background px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active && "border-2 border-accent-ink bg-accent",
                    )}
                    key={s.id}
                    onClick={() => setSelectedStyleId(s.id)}
                    type="button"
                  >
                    {locale === "en" ? s.labelEn : s.labelFr}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">{t.size}</legend>
            <div className="grid grid-cols-5 gap-2">
              {product.sizes.map((size) => {
                const active = size === selectedSize
                return (
                  <button
                    aria-pressed={active}
                    className={cn(
                      "min-h-11 rounded-sm border border-border bg-background text-sm font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active && "border-2 border-accent-ink bg-accent",
                    )}
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    type="button"
                  >
                    {size}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="standard-qty">{t.quantity}</Label>
              <div className="flex items-center gap-1">
                <Button
                  aria-label={locale === "en" ? "Decrease quantity" : "Diminuer la quantité"}
                  className="min-h-11 min-w-11 text-lg font-bold"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  type="button"
                  variant="outline"
                >
                  −
                </Button>
                <Input
                  className="min-h-11 w-20 text-center text-base tabular-nums"
                  id="standard-qty"
                  min={1}
                  onChange={(e) =>
                    setQuantity(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
                  }
                  type="number"
                  value={quantity}
                />
                <Button
                  aria-label={locale === "en" ? "Increase quantity" : "Augmenter la quantité"}
                  className="min-h-11 min-w-11 text-lg font-bold"
                  onClick={() => setQuantity((q) => q + 1)}
                  type="button"
                  variant="outline"
                >
                  +
                </Button>
              </div>
            </div>

            <Modal
              description={t.bulkHint}
              locale={locale}
              onOpenChange={setBulkOpen}
              open={bulkOpen}
              side="bottom"
              title={t.bulk}
              trigger={
                <Button className="min-h-11" type="button" variant="outline">
                  {t.bulk}
                </Button>
              }
            >
              <div className="flex flex-col gap-3">
                {bulkLines.map((line, index) => (
                  <fieldset
                    className="grid grid-cols-2 gap-2 rounded-sm border border-border p-3 sm:grid-cols-3"
                    key={line.id}
                  >
                    <legend className="px-1 text-sm font-medium">
                      {t.line} {index + 1}
                    </legend>
                    <select
                      aria-label={`${t.colorLine} ${index + 1}`}
                      className="min-h-11 w-full rounded-sm border border-input bg-background px-2 text-sm"
                      onChange={(e) => updateLine(line.id, { colorId: e.target.value })}
                      value={line.colorId ?? ""}
                    >
                      {colors.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={`${t.materialLine} ${index + 1}`}
                      className="min-h-11 w-full rounded-sm border border-input bg-background px-2 text-sm"
                      onChange={(e) => updateLine(line.id, { materialId: e.target.value })}
                      value={line.materialId}
                    >
                      {product.materials.map((option) => (
                        <option key={option.id} value={option.id}>
                          {locale === "en" ? option.labelEn : option.labelFr}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={`${t.styleLine} ${index + 1}`}
                      className="min-h-11 w-full rounded-sm border border-input bg-background px-2 text-sm"
                      onChange={(e) => updateLine(line.id, { styleId: e.target.value })}
                      value={line.styleId}
                    >
                      {product.styles.map((option) => (
                        <option key={option.id} value={option.id}>
                          {locale === "en" ? option.labelEn : option.labelFr}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={`${t.sizeLine} ${index + 1}`}
                      className="min-h-11 w-full rounded-sm border border-input bg-background px-2 text-sm"
                      onChange={(e) => updateLine(line.id, { size: e.target.value })}
                      value={line.size}
                    >
                      {product.sizes.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <Input
                      aria-label={`${t.quantityLine} ${index + 1}`}
                      className="min-h-11 text-base tabular-nums"
                      min={1}
                      onChange={(e) =>
                        updateLine(line.id, {
                          quantity: Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                        })
                      }
                      type="number"
                      value={line.quantity}
                    />
                    <Button
                      aria-label={`${t.removeLine} ${index + 1}`}
                      className="min-h-11"
                      onClick={() => setBulkLines((prev) => prev.filter((l) => l.id !== line.id))}
                      type="button"
                      variant="outline"
                    >
                      {t.remove}
                    </Button>
                  </fieldset>
                ))}
                {bulkLines.length === 0 && (
                  <p className="text-sm text-muted-foreground" role="status">
                    {t.emptyBulk}
                  </p>
                )}
                <Button
                  className="min-h-11"
                  disabled={bulkLines.length >= MAX_ORDER_LINES}
                  onClick={() => {
                    lineCount.current += 1
                    setBulkLines((prev) => [...prev, newLine(lineCount.current)])
                  }}
                  type="button"
                  variant="outline"
                >
                  {t.addLine}
                </Button>
                {!bulkPricing.ok && (
                  <p className="text-sm text-destructive" role="alert">
                    {bulkPricing.message}
                  </p>
                )}
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm font-medium">{t.bulkTotal}</span>
                  <span className="text-lg font-bold">
                    {bulkPricing.ok ? <PriceFcfa amount={bulkPricing.totalFcfa} /> : "—"}
                  </span>
                </div>
                <Button
                  className="min-h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90"
                  disabled={!bulkPricing.ok || bulkLines.length === 0}
                  onClick={handleBulkAdd}
                  type="button"
                >
                  {t.addBulk}
                </Button>
              </div>
            </Modal>
          </div>

          {!standardPricing.ok && (
            <p className="text-sm font-medium text-destructive" role="alert">
              {standardPricing.message}
            </p>
          )}
          {feedback && <p className="text-sm font-medium text-accent-ink">{feedback}</p>}
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 flex items-center justify-between gap-4 border-t border-border bg-background px-4 py-3 sm:mx-0 sm:rounded-sm sm:border">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">{t.total}</span>
          <span className="text-lg font-bold">
            {standardPricing.ok ? <PriceFcfa amount={standardPricing.lineTotalFcfa} /> : "—"}
          </span>
        </div>
        <Button
          className="min-h-11 bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90"
          disabled={!standardPricing.ok}
          onClick={handleStandardAdd}
          type="button"
        >
          {t.add}
        </Button>
      </div>
    </div>
  )
}

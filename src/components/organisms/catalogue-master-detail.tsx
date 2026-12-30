"use client"

import Link from "next/link"
import { useMemo, useState } from "react"

import { Button, buttonVariants } from "@/components/atoms/button"
import { Card, CardContent } from "@/components/atoms/card"
import { ColorSwatch } from "@/components/atoms/color-swatch"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import type { Locale } from "@/lib/i18n/config"
import { cn } from "@/lib/utils"
import {
  type CatalogOption,
  type CatalogSort,
  filterProducts,
  offersColor,
  type PublicProductDetail,
} from "@/modules/catalog/domain"
import type { PublicColor } from "@/modules/colors/domain"

const VISIBLE_CATEGORIES = ["classique", "oversize", "polo"] as const

const COPY = {
  fr: {
    title: "Catalogue",
    lead: "Sélectionnez un modèle pour comparer les teintes validées, coupes et matières.",
    empty: "Aucun article ne correspond à ces critères.",
    all: "Toutes",
    configure: "Configurer le modèle",
    filters: "Filtres",
    color: "Couleur",
    cut: "Coupe",
    material: "Matière",
    maxPrice: "Prix maximum (FCFA)",
    sort: "Trier",
    sortDefault: "Nouveautés",
    priceAsc: "Prix croissant",
    priceDesc: "Prix décroissant",
    any: "Indifférent",
    reset: "Réinitialiser les filtres",
    sizes: "Tailles",
    categories: {
      classique: "Tee-shirts unis",
      oversize: "Oversize",
      polo: "Polos",
    },
  },
  en: {
    title: "Catalog",
    lead: "Select a model to compare validated shades, cuts and fabrics.",
    empty: "No item matches these filters.",
    all: "All",
    configure: "Configure model",
    filters: "Filters",
    color: "Colour",
    cut: "Cut",
    material: "Material",
    maxPrice: "Maximum price (FCFA)",
    sort: "Sort",
    sortDefault: "Newest",
    priceAsc: "Price, low to high",
    priceDesc: "Price, high to low",
    any: "Any",
    reset: "Reset filters",
    sizes: "Sizes",
    categories: {
      classique: "Plain t-shirts",
      oversize: "Oversize",
      polo: "Polo shirts",
    },
  },
}

const NO_FILTERS = { styleId: "", materialId: "", colorId: "", maxPrice: "", sort: "" }

/** Les options proposées par au moins un produit, sans doublon. */
function facet(options: readonly CatalogOption[][]): CatalogOption[] {
  return [...new Map(options.flat().map((option) => [option.id, option])).values()]
}

export type CatalogueMasterDetailProps = {
  locale: Locale
  products: readonly PublicProductDetail[]
  colors: readonly PublicColor[]
  initialCategory?: string
}

/**
 * Catalogue maître-détail continu 40/60 (variante B retenue).
 * Liste à gauche, inspecteur teinté en direct à droite ; catégorie technique `lot` masquée.
 */
export function CatalogueMasterDetail({
  locale,
  products,
  colors,
  initialCategory = "",
}: CatalogueMasterDetailProps) {
  const t = COPY[locale]
  const [category, setCategory] = useState(
    VISIBLE_CATEGORIES.includes(initialCategory as (typeof VISIBLE_CATEGORIES)[number])
      ? initialCategory
      : "",
  )
  const [selectedSlug, setSelectedSlug] = useState(products[0]?.slug ?? "")
  const [previewColorId, setPreviewColorId] = useState(colors[0]?.id ?? "")
  const [filters, setFilters] = useState(NO_FILTERS)
  const setFilter = (name: keyof typeof NO_FILTERS, value: string) =>
    setFilters((previous) => ({ ...previous, [name]: value }))

  const filtered = useMemo(
    () =>
      filterProducts(products, {
        ...filters,
        category,
        maxPriceFcfa: filters.maxPrice === "" ? undefined : Number(filters.maxPrice),
        sort: (filters.sort || undefined) as CatalogSort | undefined,
      }),
    [category, filters, products],
  )
  const activeProduct = filtered.find((p) => p.slug === selectedSlug) ?? filtered[0]
  const offered = activeProduct
    ? colors.filter((color) => offersColor(activeProduct, color.id))
    : []
  const activeColor =
    offered.find((c) => c.id === (filters.colorId || previewColorId)) ?? offered[0]

  const label = (option: CatalogOption) => (locale === "en" ? option.labelEn : option.labelFr)
  const selects = [
    {
      name: "colorId",
      title: t.color,
      any: t.any,
      options: colors
        .filter((color) => products.some((p) => offersColor(p, color.id)))
        .map((color) => [color.id, color.label]),
    },
    {
      name: "styleId",
      title: t.cut,
      any: t.any,
      options: facet(products.map((p) => p.styles)).map((o) => [o.id, label(o)]),
    },
    {
      name: "materialId",
      title: t.material,
      any: t.any,
      options: facet(products.map((p) => p.materials)).map((o) => [o.id, label(o)]),
    },
    {
      name: "sort",
      title: t.sort,
      any: t.sortDefault,
      options: [
        ["price_asc", t.priceAsc],
        ["price_desc", t.priceDesc],
      ],
    },
  ] as const
  const fieldClass = "min-h-11 rounded-sm border border-input bg-background px-2 text-base"

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.lead}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            aria-pressed={category === ""}
            className="min-h-11"
            onClick={() => setCategory("")}
            size="sm"
            type="button"
            variant={category === "" ? "selected" : "outline"}
          >
            {t.all}
          </Button>
          {VISIBLE_CATEGORIES.map((cat) => (
            <Button
              aria-pressed={category === cat}
              className="min-h-11"
              key={cat}
              onClick={() => setCategory(cat)}
              size="sm"
              type="button"
              variant={category === cat ? "selected" : "outline"}
            >
              {t.categories[cat]}
            </Button>
          ))}
        </div>
      </div>

      <fieldset className="grid grid-cols-2 items-end gap-3 lg:grid-cols-6">
        <legend className="sr-only">{t.filters}</legend>
        {selects.map((select) => (
          <div className="flex min-w-0 flex-col gap-1 text-sm font-medium" key={select.name}>
            <label htmlFor={`filter-${select.name}`}>{select.title}</label>
            <select
              className={fieldClass}
              id={`filter-${select.name}`}
              onChange={(event) => setFilter(select.name, event.target.value)}
              value={filters[select.name]}
            >
              <option value="">{select.any}</option>
              {select.options.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </div>
        ))}
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
          {t.maxPrice}
          <input
            className={cn(fieldClass, "tabular-nums")}
            inputMode="numeric"
            min={0}
            onChange={(event) => setFilter("maxPrice", event.target.value)}
            step={500}
            type="number"
            value={filters.maxPrice}
          />
        </label>
        <Button
          className="min-h-11"
          onClick={() => {
            setFilters(NO_FILTERS)
            setCategory("")
          }}
          type="button"
          variant="outline"
        >
          {t.reset}
        </Button>
      </fieldset>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">{t.empty}</CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <ul className="flex min-w-0 flex-col divide-y divide-border rounded-sm border border-border lg:col-span-5">
            {filtered.map((item, idx) => {
              const selected = item.slug === activeProduct?.slug
              return (
                <li key={item.id}>
                  <button
                    aria-pressed={selected}
                    className={cn(
                      "flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selected && "bg-muted",
                    )}
                    onClick={() => setSelectedSlug(item.slug)}
                    type="button"
                  >
                    <div className="flex size-16 shrink-0 items-center justify-center rounded-sm bg-background p-1.5">
                      <TeeSilhouetteSvg
                        hex={colors[idx % Math.max(colors.length, 1)]?.hex ?? "currentColor"}
                        showTexture={false}
                        styleId={item.styles[0]?.id ?? "classique"}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.styles
                          .map((s) => (locale === "en" ? s.labelEn : s.labelFr))
                          .join(" · ")}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold tabular-nums">
                      <PriceFcfa amount={item.basePriceFcfa} />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          {activeProduct && (
            <div className="flex min-w-0 flex-col gap-4 rounded-sm border border-border bg-muted/20 p-5 lg:sticky lg:top-20 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-bold">{activeProduct.name}</h2>
                    {activeProduct.isDemo && <TransparencyBadge />}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{activeProduct.description}</p>
                </div>
                <p className="text-2xl font-bold">
                  <PriceFcfa amount={activeProduct.basePriceFcfa} />
                </p>
              </div>

              <div className="flex h-64 items-center justify-center rounded-sm border border-border bg-background p-6">
                <TeeSilhouetteSvg
                  hex={activeColor?.hex ?? "currentColor"}
                  materialId={activeProduct.materials[0]?.id}
                  styleId={activeProduct.styles[0]?.id ?? "classique"}
                />
              </div>

              {offered.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {offered.map((color) => (
                    <button
                      aria-label={color.label}
                      aria-pressed={color.id === activeColor?.id}
                      className={cn(
                        "flex min-h-11 items-center gap-2 rounded-sm border border-border bg-background px-2.5 text-xs font-medium",
                        color.id === activeColor?.id && "border-2 border-accent-ink bg-accent",
                      )}
                      key={color.id}
                      onClick={() => {
                        setPreviewColorId(color.id)
                        // Le filtre actif suit la pastille choisie au lieu de disparaître.
                        if (filters.colorId) setFilter("colorId", color.id)
                      }}
                      type="button"
                    >
                      <ColorSwatch decorative hex={color.hex} label={color.label} size="sm" />
                      <span>{color.label}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
                <span>
                  {t.sizes} : {activeProduct.sizes.join(" · ")}
                </span>
                <Link
                  className={buttonVariants({ className: "min-h-11 px-6 font-semibold" })}
                  href={`/${locale}/produits/${activeProduct.slug}`}
                >
                  {t.configure}
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

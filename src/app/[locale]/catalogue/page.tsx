import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { Button, buttonVariants } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { getDb } from "@/db"
import { isLocale, type Locale } from "@/lib/i18n/config"
import { PRODUCT_CATEGORIES, type ProductCategory } from "@/modules/catalog/domain"
import { type CatalogSort, listCatalogFacets, listPublicProducts } from "@/modules/catalog/server"

const COPY = {
  fr: {
    title: "Catalogue",
    lead: "Choisissez un modèle pour configurer couleur, coupe, matière et quantité.",
    empty: "Aucun article ne correspond à ces critères.",
    category: "Catégorie",
    style: "Coupe",
    material: "Matière",
    price: "Prix maximum",
    sort: "Trier par",
    all: "Toutes",
    anyPrice: "Sans limite",
    apply: "Appliquer",
    reset: "Réinitialiser",
    sorts: { newest: "Nouveautés", price_asc: "Prix croissant", price_desc: "Prix décroissant" },
    categories: {
      classique: "Tee-shirts unis",
      oversize: "Oversize",
      polo: "Polos",
      autre: "Autres",
      lot: "Lots",
    },
  },
  en: {
    title: "Catalog",
    lead: "Pick a model to configure colour, cut, fabric and quantity.",
    empty: "No item matches these filters.",
    category: "Category",
    style: "Cut",
    material: "Fabric",
    price: "Maximum price",
    sort: "Sort by",
    all: "All",
    anyPrice: "No limit",
    apply: "Apply",
    reset: "Reset",
    sorts: { newest: "Newest", price_asc: "Price, low to high", price_desc: "Price, high to low" },
    categories: {
      classique: "Plain t-shirts",
      oversize: "Oversize",
      polo: "Polo shirts",
      autre: "Other",
      lot: "Bundles",
    },
  },
}

const SORTS: readonly CatalogSort[] = ["newest", "price_asc", "price_desc"]
const PRICE_CEILINGS = [9_000, 10_000, 12_000, 15_000]

type Search = Record<string, string | string[] | undefined>
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Search> }

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: COPY[locale].title } : {}
}

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : "")

function Filter({
  name,
  label,
  value,
  options,
  anyLabel,
}: {
  name: string
  label: string
  value: string
  options: readonly { id: string; label: string }[]
  anyLabel?: string
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <select
        className="min-h-11 rounded-sm border border-input bg-background px-2 text-base"
        defaultValue={value}
        name={name}
      >
        {anyLabel && <option value="">{anyLabel}</option>}
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

async function Results({
  locale,
  searchParams,
}: {
  locale: Locale
  searchParams: Promise<Search>
}) {
  const search = await searchParams
  await connection()
  const t = COPY[locale]
  const category = PRODUCT_CATEGORIES.find((entry) => entry === one(search.category))
  const sort = SORTS.find((entry) => entry === one(search.sort)) ?? "newest"
  const styleId = one(search.style)
  const materialId = one(search.material)
  const maxPriceFcfa = Number(one(search.max)) || undefined

  const db = getDb()
  const [items, facets] = db
    ? await Promise.all([
        listPublicProducts(db, { locale, sort, category, styleId, materialId, maxPriceFcfa }),
        listCatalogFacets(db, locale),
      ])
    : [[], { styles: [], materials: [] }]

  return (
    <>
      <form
        className="grid items-end gap-3 sm:grid-cols-3 lg:grid-cols-6"
        key={JSON.stringify(search)}
        method="get"
      >
        <Filter
          anyLabel={t.all}
          label={t.category}
          name="category"
          options={PRODUCT_CATEGORIES.map((id: ProductCategory) => ({
            id,
            label: t.categories[id],
          }))}
          value={category ?? ""}
        />
        <Filter
          anyLabel={t.all}
          label={t.style}
          name="style"
          options={facets.styles}
          value={styleId}
        />
        <Filter
          anyLabel={t.all}
          label={t.material}
          name="material"
          options={facets.materials}
          value={materialId}
        />
        <Filter
          anyLabel={t.anyPrice}
          label={t.price}
          name="max"
          options={PRICE_CEILINGS.map((price) => ({
            id: String(price),
            label: `${price.toLocaleString("fr-FR")} FCFA`,
          }))}
          value={one(search.max)}
        />
        <Filter
          label={t.sort}
          name="sort"
          options={SORTS.map((id) => ({ id, label: t.sorts[id] }))}
          value={sort}
        />
        <div className="flex gap-2">
          <Button className="min-h-11" type="submit">
            {t.apply}
          </Button>
          <Link
            className={buttonVariants({ variant: "outline", className: "min-h-11" })}
            href={`/${locale}/catalogue`}
          >
            {t.reset}
          </Link>
        </div>
      </form>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">{t.empty}</CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link className="group block" href={`/${locale}/produits/${item.slug}`} key={item.id}>
              <Card className="h-full transition-colors group-hover:border-accent-ink">
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-lg">{item.name}</CardTitle>
                    {item.isDemo && <TransparencyBadge />}
                  </div>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xl font-bold">
                    <PriceFcfa amount={item.basePriceFcfa} />
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

export default async function CataloguePage({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const t = COPY[locale]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.lead}</p>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
        <Results locale={locale} searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

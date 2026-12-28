import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { CatalogueMasterDetail } from "@/components/organisms/catalogue-master-detail"
import { getDb } from "@/db"
import { isLocale, type Locale } from "@/lib/i18n/config"
import type { PublicProductDetail } from "@/modules/catalog/domain"
import { getPublicProductBySlug, listPublicProducts } from "@/modules/catalog/server"
import type { PublicColor } from "@/modules/colors/domain"
import { listPublicColors } from "@/modules/colors/server"

const COPY = {
  fr: { title: "Catalogue" },
  en: { title: "Catalog" },
}

type Search = Record<string, string | string[] | undefined>
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Search> }

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: COPY[locale].title } : {}
}

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : "")

async function CatalogueLoader({
  locale,
  searchParams,
}: {
  locale: Locale
  searchParams: Promise<Search>
}) {
  const search = await searchParams
  await connection()
  const db = getDb()

  let products: PublicProductDetail[] = []
  let colors: PublicColor[] = []

  if (db) {
    const [dbSummaries, dbColors] = await Promise.all([
      listPublicProducts(db, { locale }),
      listPublicColors(db, locale),
    ])
    colors = dbColors
    if (dbSummaries.length > 0) {
      const details = await Promise.all(
        dbSummaries.map((item) => getPublicProductBySlug(db, item.slug, locale)),
      )
      products = details.filter((item): item is PublicProductDetail => item !== null)
    }
  }

  return (
    <CatalogueMasterDetail
      colors={colors}
      initialCategory={one(search.category)}
      locale={locale}
      products={products}
    />
  )
}

export default async function CataloguePage({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <Suspense fallback={<p className="p-8 text-sm text-muted-foreground">…</p>}>
      <CatalogueLoader locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

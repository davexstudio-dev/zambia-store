import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { HomeContent } from "@/components/organisms/home-content"
import { getDb } from "@/db"
import { isLocale, type Locale } from "@/lib/i18n/config"
import type { PublicProductDetail } from "@/modules/catalog/domain"
import { getPublicProductBySlug, listPublicProducts } from "@/modules/catalog/server"
import type { PublicColor } from "@/modules/colors/domain"
import { listPublicColors } from "@/modules/colors/server"

/** Deux rangées du Rayon ; le catalogue, lié dessous, montre tout. */
const SHELF_SIZE = 8

async function HomeLoader({ locale }: { locale: Locale }) {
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
        dbSummaries
          .slice(0, SHELF_SIZE)
          .map((item) => getPublicProductBySlug(db, item.slug, locale)),
      )
      products = details.filter((item): item is PublicProductDetail => item !== null)
    }
  }

  return <HomeContent colors={colors} locale={locale} products={products} />
}

export default async function LocaleHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">…</div>}>
      <HomeLoader locale={locale} />
    </Suspense>
  )
}

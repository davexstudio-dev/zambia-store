import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { ProductPurchase } from "@/components/organisms/product-purchase"
import { getDb } from "@/db"
import { isLocale } from "@/lib/i18n/config"
import { getPublicProductBySlug } from "@/modules/catalog/server"
import { listPublicColors } from "@/modules/colors/server"

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  await connection()
  const db = getDb()
  const product = db ? await getPublicProductBySlug(db, slug, locale) : null
  return { title: product?.name ?? "T-shirt" }
}

async function ProductLoader({ params }: Props) {
  const { locale, slug } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  // Prices and published state change at any time: never prerender them.
  await connection()
  const db = getDb()
  if (!db) {
    notFound()
  }

  const [product, colors] = await Promise.all([
    getPublicProductBySlug(db, slug, locale),
    listPublicColors(db, locale),
  ])

  if (!product) {
    notFound()
  }

  return <ProductPurchase colors={colors} locale={locale} product={product} />
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">…</div>}>
      <ProductLoader params={params} />
    </Suspense>
  )
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { ProductPurchase } from "@/components/organisms/product-purchase"
import { getDb } from "@/db"
import { isLocale } from "@/lib/i18n/config"
import { getPublicProductBySlug } from "@/modules/catalog/server"
import { listPublicColors } from "@/modules/colors/server"

type Props = {
  params: Promise<{ locale: string; slug: string }>
  searchParams: Promise<{ color?: string | string[] }>
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  await connection()
  const db = getDb()
  const product = db ? await getPublicProductBySlug(db, slug, locale) : null
  return { title: product?.name ?? "T-shirt" }
}

async function ProductLoader({ params, searchParams }: Props) {
  const [{ locale, slug }, { color }] = await Promise.all([params, searchParams])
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

  const initialColorId = typeof color === "string" ? color : undefined

  return (
    <ProductPurchase
      colors={colors}
      initialColorId={initialColorId}
      key={initialColorId}
      locale={locale}
      product={product}
    />
  )
}

export default function ProductPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">…</div>}>
      <ProductLoader params={params} searchParams={searchParams} />
    </Suspense>
  )
}

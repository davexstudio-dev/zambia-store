import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ProductConfigurator } from "@/components/organisms/product-configurator"
import { PublicTemplate } from "@/components/templates/public-template"
import { getDb } from "@/db"
import { isLocale } from "@/lib/i18n/config"
import { getPublicProductBySlug } from "@/modules/catalog/server"
import { listPublicColors } from "@/modules/colors/server"

export const metadata: Metadata = {
  title: "Produit — ZAMBIA STORE",
}

async function ProductLoader({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params
  if (!isLocale(locale)) {
    notFound()
  }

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

  return (
    <PublicTemplate locale={locale}>
      <ProductConfigurator colors={colors} locale={locale} product={product} />
    </PublicTemplate>
  )
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Chargement…</div>}>
      <ProductLoader params={params} />
    </Suspense>
  )
}

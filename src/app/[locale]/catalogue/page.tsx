import { dehydrate, HydrationBoundary } from "@tanstack/react-query"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { CataloguePanel } from "@/components/organisms/catalogue-panel"
import { getDb } from "@/db"
import { isLocale, type Locale } from "@/lib/i18n/config"
import { makeQueryClient } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"
import { listPublicProductDetails } from "@/modules/catalog/server"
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

  // Read straight from the database, under the keys the client queries: no second round trip.
  const client = makeQueryClient()
  const [products, colors] = db
    ? await Promise.all([listPublicProductDetails(db, locale), listPublicColors(db, locale)])
    : [[], []]
  client.setQueryData(orpc.catalog.listDetails.queryKey({ input: { locale } }), products)
  client.setQueryData(orpc.colors.listPublic.queryKey({ input: { locale } }), colors)

  const state = dehydrate(client)
  // Otherwise each request would leave its 24 h collection timers behind on the server.
  client.clear()

  return (
    <HydrationBoundary state={state}>
      <CataloguePanel initialCategory={one(search.category)} locale={locale} />
    </HydrationBoundary>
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

"use client"

import { useQuery } from "@tanstack/react-query"

import { CatalogueMasterDetail } from "@/components/organisms/catalogue-master-detail"
import type { Locale } from "@/lib/i18n/config"
import { CATALOG_STALE_TIME } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"

const COPY = {
  fr: { loading: "Chargement du catalogue…", error: "Catalogue indisponible pour le moment." },
  en: { loading: "Loading the catalogue…", error: "The catalogue is unavailable right now." },
} satisfies Record<Locale, unknown>

/** Feeds the catalogue from the query cache: prefetched by the server, kept for offline use. */
export function CataloguePanel({
  locale,
  initialCategory,
}: {
  locale: Locale
  initialCategory?: string
}) {
  const t = COPY[locale]
  const products = useQuery(
    orpc.catalog.listDetails.queryOptions({ input: { locale }, staleTime: CATALOG_STALE_TIME }),
  )
  const colors = useQuery(
    orpc.colors.listPublic.queryOptions({ input: { locale }, staleTime: CATALOG_STALE_TIME }),
  )

  // Cached data stays on screen when a refresh fails: the header badge says why.
  if (!products.data || !colors.data) {
    return (
      <output className="block p-8 text-sm text-muted-foreground">
        {products.isError || colors.isError ? t.error : t.loading}
      </output>
    )
  }

  return (
    <CatalogueMasterDetail
      colors={colors.data}
      initialCategory={initialCategory}
      locale={locale}
      products={products.data}
    />
  )
}

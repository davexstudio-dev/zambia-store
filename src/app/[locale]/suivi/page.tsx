import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { OrderTrackingPanel } from "@/components/organisms/order-tracking-panel"
import { PublicTemplate } from "@/components/templates/public-template"
import { isLocale } from "@/lib/i18n/config"

export const metadata: Metadata = {
  title: "Suivi de commande — ZAMBIA STORE",
}

async function TrackingLoader({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ order?: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const sp = await searchParams

  return (
    <PublicTemplate locale={locale}>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Suivi de commande</h1>
        <OrderTrackingPanel initialOrderNumber={sp.order ?? ""} />
      </div>
    </PublicTemplate>
  )
}

export default function TrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ order?: string }>
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Chargement…</div>}>
      <TrackingLoader params={params} searchParams={searchParams} />
    </Suspense>
  )
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ConsentGate } from "@/components/organisms/consent"
import { OrderTrackingPanel } from "@/components/organisms/order-tracking-panel"
import { isLocale } from "@/lib/i18n/config"

const TITLE = { fr: "Suivi de commande", en: "Order tracking" }

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ order?: string }>
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: TITLE[locale] } : {}
}

async function TrackingLoader({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const { order = "" } = await searchParams
  return (
    <ConsentGate locale={locale} title={TITLE[locale]}>
      <OrderTrackingPanel key={order} initialOrderNumber={order} locale={locale} />
    </ConsentGate>
  )
}

export default function TrackingPage(props: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">…</div>}>
      <TrackingLoader {...props} />
    </Suspense>
  )
}

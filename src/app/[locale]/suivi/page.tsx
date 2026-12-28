import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { OrderTrackingPanel } from "@/components/organisms/order-tracking-panel"
import { PageVariantsPrototype } from "@/components/organisms/page-variants-prototype"
import { parseVariant } from "@/components/organisms/page-variants-prototype/variants"
import { isDesignSystemEnabled } from "@/lib/design-system-access"
import { isLocale } from "@/lib/i18n/config"

const COPY = {
  fr: { title: "Suivi de commande", heading: "Suivi de commande" },
  en: { title: "Order tracking", heading: "Order tracking" },
}

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ order?: string; variant?: string }>
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: COPY[locale].title } : {}
}

async function TrackingLoader({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const sp = await searchParams
  // Prototype : remplace la page par une variante, hors production seulement.
  const variant = locale === "fr" && isDesignSystemEnabled() ? parseVariant(sp.variant) : null
  if (variant) {
    return <PageVariantsPrototype page="suivi" variant={variant} />
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">{COPY[locale].heading}</h1>
      <OrderTrackingPanel initialOrderNumber={sp.order ?? ""} locale={locale} />
    </div>
  )
}

export default function TrackingPage(props: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">…</div>}>
      <TrackingLoader {...props} />
    </Suspense>
  )
}

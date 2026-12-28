import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { PageVariantsPrototype } from "@/components/organisms/page-variants-prototype"
import { parseVariant } from "@/components/organisms/page-variants-prototype/variants"
import { StudioSimulatedPanel } from "@/components/organisms/studio-simulated-panel"
import { isDesignSystemEnabled } from "@/lib/design-system-access"
import { isLocale, type Locale } from "@/lib/i18n/config"

const COPY = {
  fr: { title: "Studio (simulé)", heading: "Studio créatif" },
  en: { title: "Studio (simulated)", heading: "Creative studio" },
}

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ variant?: string }>
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: COPY[locale].title } : {}
}

function StudioContent({ locale }: { locale: Locale }) {
  const t = COPY[locale]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t.heading}</h1>
      </div>
      <StudioSimulatedPanel locale={locale} />
    </div>
  )
}

/** Prototype : remplace la page par une variante, hors production seulement. */
async function StudioVariantGate({
  locale,
  searchParams,
}: Pick<Props, "searchParams"> & { locale: Locale }) {
  const variant = parseVariant((await searchParams).variant)
  return variant ? (
    <PageVariantsPrototype page="studio" variant={variant} />
  ) : (
    <StudioContent locale={locale} />
  )
}

export default async function StudioPage({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const content = <StudioContent locale={locale} />
  if (locale !== "fr" || !isDesignSystemEnabled()) {
    return content
  }
  return (
    <Suspense fallback={content}>
      <StudioVariantGate locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

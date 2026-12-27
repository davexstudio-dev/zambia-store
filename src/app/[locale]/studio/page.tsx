import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { StudioSimulatedPanel } from "@/components/organisms/studio-simulated-panel"
import { isLocale } from "@/lib/i18n/config"

const COPY = {
  fr: { title: "Studio (simulé)", heading: "Studio créatif" },
  en: { title: "Studio (simulated)", heading: "Creative studio" },
}

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: COPY[locale].title } : {}
}

export default async function StudioPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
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

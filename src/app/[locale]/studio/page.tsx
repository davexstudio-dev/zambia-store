import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ConsentGate } from "@/components/organisms/consent"
import { StudioSimulatedPanel } from "@/components/organisms/studio-simulated-panel"
import { isLocale } from "@/lib/i18n/config"

const TITLE = { fr: "Studio (simulé)", en: "Studio (simulated)" }

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: TITLE[locale] } : {}
}

export default async function StudioPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  return (
    <ConsentGate locale={locale} title={TITLE[locale]}>
      <StudioSimulatedPanel locale={locale} />
    </ConsentGate>
  )
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { PublicSavPanel } from "@/components/organisms/public-sav-panel"
import { isLocale } from "@/lib/i18n/config"

const COPY = {
  fr: {
    title: "Service après-vente",
    heading: "Service après-vente (SAV)",
    lead: "Ouvrez une demande ou suivez vos échanges avec votre numéro SAV et votre code secret.",
  },
  en: {
    title: "After-sales support",
    heading: "After-sales support",
    lead: "Open a request, or follow it with your request number and secret code.",
  },
}

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ order?: string }>
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: COPY[locale].title } : {}
}

async function SavLoader({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const sp = await searchParams
  const t = COPY[locale]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t.heading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.lead}</p>
      </div>
      <PublicSavPanel initialOrderNumber={sp.order ?? ""} locale={locale} />
    </div>
  )
}

export default function SavPage(props: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">…</div>}>
      <SavLoader {...props} />
    </Suspense>
  )
}

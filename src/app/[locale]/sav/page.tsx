import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { PublicSavPanel } from "@/components/organisms/public-sav-panel"
import { isLocale } from "@/lib/i18n/config"

const TITLE = { fr: "Service après-vente", en: "After-sales support" }

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ order?: string }>
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: TITLE[locale] } : {}
}

async function SavLoader({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const { order = "" } = await searchParams
  return <PublicSavPanel key={order} initialOrderNumber={order} locale={locale} />
}

export default function SavPage(props: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">…</div>}>
      <SavLoader {...props} />
    </Suspense>
  )
}

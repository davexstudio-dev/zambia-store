import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PublicTemplate } from "@/components/templates/public-template"
import { isLocale, LOCALES } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  title: "ZAMBIA STORE",
  description: "Boutique de tee-shirts personnalisables",
}

export default async function LocaleHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const dict = getDictionary(locale)

  return (
    <PublicTemplate locale={locale}>
      <section className="flex flex-col gap-4 py-8 sm:py-16">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{dict.brand}</h1>
        <p className="max-w-2xl text-lg text-foreground">{dict.tagline}</p>
        <p className="max-w-2xl text-sm text-muted-foreground">{dict.heroLead}</p>
        <p className="text-xs text-muted-foreground">{dict.heroNote}</p>
      </section>
    </PublicTemplate>
  )
}

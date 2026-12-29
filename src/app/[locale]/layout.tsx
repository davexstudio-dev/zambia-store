import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PublicTemplate } from "@/components/templates/public-template"
import { isDesignSystemEnabled } from "@/lib/design-system-access"
import { isLocale, LOCALES } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { htmlClassName } from "../fonts"
import "../globals.css"

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  return {
    title: { default: "ZAMBIA STORE", template: "%s — ZAMBIA STORE" },
    description: getDictionary(locale).tagline,
  }
}

/** One root layout per language: correct `lang`, and the header (with music) stays mounted. */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <html className={htmlClassName} lang={locale}>
      <body className="flex min-h-full flex-col">
        <PublicTemplate footerPrototype={isDesignSystemEnabled()} locale={locale}>
          {children}
        </PublicTemplate>
      </body>
    </html>
  )
}

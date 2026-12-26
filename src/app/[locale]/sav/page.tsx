import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PublicSavPanel } from "@/components/organisms/public-sav-panel"
import { PublicTemplate } from "@/components/templates/public-template"
import { isLocale, LOCALES } from "@/lib/i18n/config"

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  title: "Service après-vente — ZAMBIA STORE",
}

export default async function SavPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <PublicTemplate locale={locale}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Service après-vente (SAV)</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ouvrez une demande ou suivez vos échanges avec votre numéro SAV et votre code secret.
          </p>
        </div>
        <PublicSavPanel />
      </div>
    </PublicTemplate>
  )
}

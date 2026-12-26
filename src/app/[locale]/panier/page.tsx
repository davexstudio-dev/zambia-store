import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CartCheckoutPanel } from "@/components/organisms/cart-checkout-panel"
import { PublicTemplate } from "@/components/templates/public-template"
import { isLocale, LOCALES } from "@/lib/i18n/config"

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  title: "Panier — ZAMBIA STORE",
}

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <PublicTemplate locale={locale}>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Panier et commande</h1>
        <CartCheckoutPanel locale={locale} />
      </div>
    </PublicTemplate>
  )
}

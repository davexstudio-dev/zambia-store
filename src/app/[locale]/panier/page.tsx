import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CartCheckoutPanel } from "@/components/organisms/cart-checkout-panel"
import { ConsentGate } from "@/components/organisms/consent"
import { isLocale } from "@/lib/i18n/config"

const COPY = {
  fr: { title: "Panier", heading: "Panier et commande" },
  en: { title: "Cart", heading: "Cart and checkout" },
}

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  return isLocale(locale) ? { title: COPY[locale].title } : {}
}

export default async function CartPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const t = COPY[locale]

  return (
    <ConsentGate locale={locale} title={t.heading}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.heading}</h1>
        </div>
        <CartCheckoutPanel locale={locale} />
      </div>
    </ConsentGate>
  )
}

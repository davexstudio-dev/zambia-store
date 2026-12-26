import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { PublicTemplate } from "@/components/templates/public-template"
import { getDb } from "@/db"
import { isLocale, LOCALES } from "@/lib/i18n/config"
import { listPublicProducts } from "@/modules/catalog/server"

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  title: "Catalogue — ZAMBIA STORE",
}

export default async function CataloguePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }

  const db = getDb()
  const items = db ? await listPublicProducts(db, { locale, sort: "newest" }) : []

  return (
    <PublicTemplate locale={locale}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {locale === "en" ? "Catalog" : "Catalogue"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {locale === "en"
              ? "Select a model to configure shade, cut, fabric and quantity."
              : "Choisissez un modèle pour configurer couleur, coupe, matière et quantité."}
          </p>
        </div>

        {items.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-sm text-muted-foreground">
              {locale === "en"
                ? "No published products yet. Connect DATABASE_URL and run pnpm db:seed."
                : "Aucun produit publié pour le moment. Configurez DATABASE_URL et lancez pnpm db:seed."}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <Link className="group block" href={`/${locale}/produits/${item.slug}`} key={item.id}>
                <Card className="h-full transition-colors group-hover:border-accent-ink">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      {item.isDemo && <TransparencyBadge />}
                    </div>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xl font-bold">
                      <PriceFcfa amount={item.basePriceFcfa} />
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PublicTemplate>
  )
}

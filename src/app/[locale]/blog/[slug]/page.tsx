import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { Badge } from "@/components/atoms/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { getDb } from "@/db"
import { isLocale } from "@/lib/i18n/config"
import { listPublicProducts } from "@/modules/catalog/server"
import { getBlogPost } from "@/modules/content/server"

type Props = { params: Promise<{ locale: string; slug: string }> }

export const metadata: Metadata = {
  title: "Article",
}

function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 180))
}

async function Article({ params }: Props) {
  const { locale, slug } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  await connection()
  const db = getDb()
  const post = db ? await getBlogPost(db, slug, locale) : null
  if (!post) {
    notFound()
  }

  const minutes = estimateReadingMinutes(post.body)
  const relatedProducts = db ? (await listPublicProducts(db, { locale })).slice(0, 2) : []

  return (
    <article className="mx-auto max-w-prose space-y-6">
      <Link
        className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
        href={`/${locale}/blog`}
      >
        ← {locale === "en" ? "Back to blog" : "Retour au blog"}
      </Link>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>{post.publishedAt}</span>
          <Badge variant="secondary">
            {minutes} min {locale === "en" ? "read" : "de lecture"}
          </Badge>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{post.title}</h1>
      </div>

      <p className="text-base leading-relaxed">{post.body}</p>

      <section className="space-y-3 border-t border-border pt-6">
        <h2 className="text-xl font-bold">
          {locale === "en" ? "Quick comparison: cuts & weights" : "Comparatif coupes et grammages"}
        </h2>
        <div className="overflow-x-auto rounded-sm border border-border">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-border bg-muted text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-semibold">
                  {locale === "en" ? "Weight / Cut" : "Grammage / Coupe"}
                </th>
                <th className="px-3 py-2 font-semibold">{locale === "en" ? "Feel" : "Tenue"}</th>
                <th className="px-3 py-2 font-semibold">
                  {locale === "en" ? "Best for" : "Usage"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-3 py-2 font-medium">
                  180 g/m² · {locale === "en" ? "Classic" : "Classique"}
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {locale === "en" ? "Light & breathable" : "Léger et respirant"}
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {locale === "en" ? "Daily wear, heat" : "Quotidien, forte chaleur"}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-medium">
                  240 g/m² · {locale === "en" ? "Classic / Oversize" : "Classique / Oversize"}
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {locale === "en" ? "Balanced structure" : "Tenue équilibrée"}
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {locale === "en" ? "All-round staple" : "Pièce polyvalente"}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-medium">280 g/m² · Oversize</td>
                <td className="px-3 py-2 text-muted-foreground">
                  {locale === "en" ? "Dense & crisp drape" : "Dense, tombé structuré"}
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {locale === "en" ? "Statement standalone tee" : "Porté seul, coupe ample"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-xl font-bold">
            {locale === "en" ? "Related models" : "Modèles correspondants"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {relatedProducts.map((product) => (
              <Link
                className="group block"
                href={`/${locale}/produits/${product.slug}`}
                key={product.id}
              >
                <Card className="h-full transition-colors group-hover:border-accent-ink">
                  <CardHeader>
                    <CardTitle className="text-base">{product.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm font-bold">
                    <PriceFcfa amount={product.basePriceFcfa} />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}

export default function BlogPostPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
      <Article params={params} />
    </Suspense>
  )
}

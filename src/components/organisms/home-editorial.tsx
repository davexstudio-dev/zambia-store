"use client"

import Link from "next/link"
import { useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button, buttonVariants } from "@/components/atoms/button"
import { ColorSwatch } from "@/components/atoms/color-swatch"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import type { Locale } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { cn } from "@/lib/utils"
import type { PublicProductDetail } from "@/modules/catalog/domain"
import type { PublicColor } from "@/modules/colors/domain"

export type HomeEditorialProps = {
  locale: Locale
  products: readonly PublicProductDetail[]
  colors: readonly PublicColor[]
}

const COPY = {
  fr: {
    lead: "Coton dense, coupes franches, couleurs validées une à une.",
    blogTitle: "Guides de coupe et grammage",
    blogSub: "Col rond & Classique · Oversize · Polo",
    blogCta: "Lire les guides",
    cutsTitle: "Choisir par coupe",
    studioCta: "Studio créatif (simulé)",
  },
  en: {
    lead: "Heavy cotton, crisp cuts, colours validated one by one.",
    blogTitle: "Cut and fabric weight guides",
    blogSub: "Crew neck & Classic · Oversize · Polo",
    blogCta: "Read the guides",
    cutsTitle: "Shop by cut",
    studioCta: "Creative studio (simulated)",
  },
}

/**
 * Accueil éditorial contrasté (variante E retenue).
 * Bandeaux plein-bord alternant noir (#090909), accent (#DAFB56) et blanc (#FFFFFF),
 * avec silhouette SVG 2D interactive teintée par les couleurs validées en base.
 */
export function HomeEditorial({ locale, products, colors }: HomeEditorialProps) {
  const dict = getDictionary(locale)
  const t = COPY[locale]
  const [heroColorId, setHeroColorId] = useState(colors[2]?.id ?? colors[0]?.id ?? "")
  const heroColor = colors.find((c) => c.id === heroColorId) ?? colors[0]
  const heroProduct = products[3] ?? products[0]

  return (
    <div className="flex flex-col gap-0">
      <section className="-mx-4 bg-foreground px-4 py-10 text-background sm:-mx-6 sm:px-6 sm:py-14">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-6">
            <h1 className="text-4xl font-bold tracking-tight text-background sm:text-6xl">
              {dict.brand}
            </h1>
            <p className="max-w-lg text-lg text-background/85">{t.lead}</p>
            <div className="flex flex-wrap gap-3">
              <Link
                className={buttonVariants({
                  className:
                    "min-h-12 border-primary bg-primary px-6 text-base font-bold text-primary-foreground shadow-[0px_0px_0_0_var(--background)] hover:shadow-[4px_4px_0_0_var(--background)] focus-visible:shadow-[4px_4px_0_0_var(--background)]",
                })}
                href={`/${locale}/catalogue`}
              >
                {dict.home.shop}
              </Link>
              <Link
                className="inline-flex min-h-12 items-center rounded-sm border border-background/40 px-5 text-sm font-semibold text-background transition-[color,background-color,border-color,transform] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:border-background hover:bg-background/10 motion-reduce:transition-none"
                href={`/${locale}/studio`}
              >
                {t.studioCta}
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 lg:col-span-6">
            <div className="flex h-72 w-full max-w-md items-center justify-center rounded-sm bg-background p-6 text-foreground">
              <TeeSilhouetteSvg
                hex={heroColor?.hex ?? "currentColor"}
                materialId={heroProduct?.materials[0]?.id}
                styleId={heroProduct?.styles[0]?.id ?? "oversize"}
              />
            </div>
            {colors.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {colors.map((color) => {
                  const active = color.id === heroColor?.id
                  return (
                    <Button
                      aria-pressed={active}
                      className={cn(
                        "min-h-11 gap-2 border-background/30 bg-background/10 text-background hover:bg-background/20",
                        active &&
                          "border-primary bg-primary text-primary-foreground hover:bg-primary",
                      )}
                      key={color.id}
                      onClick={() => setHeroColorId(color.id)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <ColorSwatch decorative hex={color.hex} label={color.label} size="sm" />
                      <span>{color.label}</span>
                    </Button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="-mx-4 bg-primary px-4 py-8 text-primary-foreground sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t.blogTitle}</h2>
            <p className="text-sm">{t.blogSub}</p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-sm bg-foreground px-5 text-sm font-semibold text-background hover:bg-foreground/90"
            href={`/${locale}/blog`}
          >
            {t.blogCta}
          </Link>
        </div>
      </section>

      {products.length > 0 && (
        <section className="py-10">
          <h2 className="mb-5 text-2xl font-bold tracking-tight">{t.cutsTitle}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {products.slice(0, 2).map((product, index) => (
              <Link
                className="group flex flex-col justify-between gap-4 border-2 border-foreground bg-background p-6 transition-[background-color,transform,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:-translate-y-0.5 hover:bg-muted/40 hover:shadow-[4px_4px_0_0_var(--foreground)] motion-reduce:transition-none"
                href={`/${locale}/produits/${product.slug}`}
                key={product.id}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-bold">{product.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{product.description}</p>
                  </div>
                  {product.isDemo && <Badge variant="outline">DÉMO</Badge>}
                </div>
                <div className="flex items-end justify-between gap-4">
                  <span className="text-2xl font-bold">
                    <PriceFcfa amount={product.basePriceFcfa} />
                  </span>
                  <div className="h-28 w-28">
                    <TeeSilhouetteSvg
                      hex={colors[index % Math.max(colors.length, 1)]?.hex ?? "currentColor"}
                      materialId={product.materials[0]?.id}
                      styleId={product.styles[0]?.id ?? "classique"}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="border-t border-border py-10">
        <h2 className="mb-5 text-2xl font-bold tracking-tight">{dict.home.howTitle}</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {dict.home.steps.map((step, index) => (
            <li className="rounded-sm border border-border bg-background p-5" key={step.title}>
              <p className="text-base font-bold">
                {index + 1}. {step.title}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

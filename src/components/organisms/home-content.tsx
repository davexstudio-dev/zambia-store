"use client"

import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import Link from "next/link"
import { useState } from "react"

import { buttonVariants } from "@/components/atoms/button"
import { ColorSwatch } from "@/components/atoms/color-swatch"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { StudioLink } from "@/components/molecules/studio-link"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import type { Locale } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { cn } from "@/lib/utils"
import type { PublicProductDetail } from "@/modules/catalog/domain"
import type { PublicColor } from "@/modules/colors/domain"

export type HomeContentProps = {
  locale: Locale
  products: readonly PublicProductDetail[]
  colors: readonly PublicColor[]
}

const COPY = {
  fr: {
    lead: "Coton dense, coupes franches, couleurs validées une à une.",
    cut: "Coupe",
    color: (label: string) => `Couleur : ${label}`,
    chooseSize: "Choisir ma taille",
    cutsTitle: "Choisir par coupe",
    notOnSale: "Pas encore en vente",
    blogTitle: "Guides de coupe et grammage",
    blogSub: "Col rond & Classique · Oversize · Polo",
    blogCta: "Lire les guides",
    studioTitle: "Imaginez votre motif",
    studioSub: "Un aperçu, sans commande ni impression.",
  },
  en: {
    lead: "Heavy cotton, crisp cuts, colours validated one by one.",
    cut: "Cut",
    color: (label: string) => `Colour: ${label}`,
    chooseSize: "Choose my size",
    cutsTitle: "Shop by cut",
    notOnSale: "Not on sale yet",
    blogTitle: "Cut and fabric weight guides",
    blogSub: "Crew neck & Classic · Oversize · Polo",
    blogCta: "Read the guides",
    studioTitle: "Imagine your pattern",
    studioSub: "A preview, with no order or printing.",
  },
}

/** Coupes du glossaire, montrées au Rayon sans prix ni lien tant qu'aucun produit n'est publié. */
const CUTS = [
  { styleId: "col_rond", fr: "Col rond", en: "Crew neck" },
  { styleId: "col_v", fr: "Col V", en: "V-neck" },
  { styleId: "oversize", fr: "Oversize", en: "Oversize" },
  { styleId: "polo", fr: "Polo", en: "Polo" },
]

/** Annule les marges du gabarit : les bandeaux touchent l'en-tête, le pied de page et les bords. */
const BLEED = "-mx-4 sm:-mx-6"
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const TINT =
  "[&_path]:transition-[fill] [&_path]:duration-[var(--duration-medium)] motion-reduce:[&_path]:transition-none"

/** Coupe et prix montrés pour un produit : les options présélectionnées sur sa fiche. */
function toCut(product: PublicProductDetail, locale: Locale, colorId?: string) {
  const [style] = product.styles
  const [material] = product.materials
  const label = style && (locale === "fr" ? style.labelFr : style.labelEn)
  return {
    id: product.id,
    href: `/${locale}/produits/${product.slug}${colorId ? `?color=${encodeURIComponent(colorId)}` : ""}`,
    label: label ?? product.name,
    name: product.name,
    description: product.description,
    isDemo: product.isDemo,
    styleId: style?.id ?? "classique",
    materialId: material?.id,
    priceFcfa:
      product.basePriceFcfa + (style?.supplementFcfa ?? 0) + (material?.supplementFcfa ?? 0),
  }
}

function TextLink({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link
      className={cn(
        "inline-flex min-h-11 items-center gap-2 text-base font-bold underline underline-offset-4",
        FOCUS,
      )}
      href={href}
    >
      {children}
      <HugeiconsIcon
        aria-hidden="true"
        className="size-5 shrink-0"
        icon={ArrowRight01Icon}
        strokeWidth={2}
      />
    </Link>
  )
}

function ColorChoice({
  color,
  colors,
  legend,
  onChange,
}: {
  color: PublicColor
  colors: readonly PublicColor[]
  legend: string
  onChange: (id: string) => void
}) {
  return (
    <fieldset className="flex min-w-0 flex-wrap items-center gap-2">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {colors.map((item) => (
        <button
          aria-label={item.label}
          aria-pressed={item.id === color.id}
          className={cn(
            "flex size-12 items-center justify-center border-2 bg-background",
            item.id === color.id ? "border-foreground" : "border-border hover:border-input",
            FOCUS,
          )}
          key={item.id}
          onClick={() => onChange(item.id)}
          type="button"
        >
          <ColorSwatch className="border-input" decorative hex={item.hex} label={item.label} />
        </button>
      ))}
    </fieldset>
  )
}

/**
 * Accueil : la « Cabine » (une pièce à essayer par coupe et couleur, avec son prix), puis le
 * « Rayon » (toutes les coupes côte à côte). La couleur choisie teinte les deux et suit la cliente
 * sur la fiche produit.
 */
export function HomeContent({ locale, products, colors }: HomeContentProps) {
  const { brand, home } = getDictionary(locale)
  const t = COPY[locale]
  const [cutId, setCutId] = useState<string>()
  const [colorId, setColorId] = useState<string>()
  const options = products.map((product) => toCut(product, locale, colorId))
  // Deux produits de même coupe portent leur nom, sinon leurs boutons seraient identiques.
  const cuts = options.map((item) =>
    options.some((other) => other !== item && other.label === item.label)
      ? { ...item, label: item.name }
      : item,
  )
  const cut =
    cuts.find((item) => item.id === cutId) ??
    cuts.find((item) => item.styleId === "oversize") ??
    cuts[0]
  // Même couleur par défaut que la fiche produit.
  const color = colors.find((item) => item.id === colorId) ?? colors[0]
  // Sans couleur publiée : un remplissage clair, pour que les encolures restent visibles.
  const hex = color?.hex ?? "var(--muted)"
  const colorChoice = color && (
    <ColorChoice
      color={color}
      colors={colors}
      legend={t.color(color.label)}
      onChange={setColorId}
    />
  )
  const catalogue = `/${locale}/catalogue`

  return (
    <div>
      <section className={cn(BLEED, "-mt-8 grid lg:min-h-[38rem] lg:grid-cols-[1.15fr_1fr]")}>
        <div className="flex h-72 items-center justify-center bg-primary p-5 text-primary-foreground sm:h-96 lg:h-auto lg:p-10">
          <TeeSilhouetteSvg
            className={cn("max-h-[32rem] lg:h-auto lg:w-full", TINT)}
            hex={hex}
            label={cut && [cut.name, color?.label].filter(Boolean).join(", ")}
            materialId={cut?.materialId}
            styleId={cut?.styleId ?? "oversize"}
          />
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-6 px-4 py-7 sm:px-6 lg:px-10">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{brand}</h1>
            <p className="mt-2 text-base sm:text-lg">{t.lead}</p>
          </div>
          {cut && (
            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-semibold">{t.cut}</legend>
              <div className="grid grid-cols-2 border-t border-l border-input">
                {cuts.map((item) => (
                  <button
                    aria-pressed={item === cut}
                    className={cn(
                      "min-h-12 border-r border-b border-input px-3 text-left text-base font-semibold",
                      item === cut ? "bg-foreground text-background" : "hover:bg-muted",
                      FOCUS,
                    )}
                    key={item.id}
                    onClick={() => setCutId(item.id)}
                    type="button"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {colorChoice}
          {cut ? (
            <>
              <div aria-live="polite" className="border-t border-border pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">{cut.name}</h2>
                  {cut.isDemo && <TransparencyBadge />}
                </div>
                <p className="mt-1 text-base">{cut.description}</p>
                <p className="mt-3 text-2xl font-bold">
                  <PriceFcfa amount={cut.priceFcfa} />
                </p>
              </div>
              <div className="flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-center">
                <Link className={cn(buttonVariants({ size: "touch" }))} href={cut.href}>
                  {t.chooseSize}
                </Link>
                <TextLink href={catalogue}>{home.shop}</TextLink>
              </div>
            </>
          ) : (
            <Link className={cn(buttonVariants({ size: "touch" }), "self-start")} href={catalogue}>
              {home.shop}
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="home-cuts" className="pt-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl" id="home-cuts">
            {t.cutsTitle}
          </h2>
          {colorChoice}
        </div>
        <ul className="mt-6 grid grid-cols-2 border-t-2 border-l border-t-foreground border-l-border lg:grid-cols-4">
          {cuts.map((item) => (
            <li className="border-r border-b border-border" key={item.id}>
              <Link
                className={cn(
                  "group flex h-full flex-col p-3 hover:bg-muted sm:p-5",
                  FOCUS,
                  "focus-visible:-outline-offset-2",
                )}
                href={item.href}
              >
                <span className="flex h-36 justify-center sm:h-60">
                  <TeeSilhouetteSvg
                    className={TINT}
                    hex={hex}
                    materialId={item.materialId}
                    styleId={item.styleId}
                  />
                </span>
                <h3 className="mt-4 text-lg font-bold underline-offset-4 group-hover:underline sm:text-xl">
                  {item.label}
                </h3>
                <p className="mt-1 hidden text-sm text-muted-foreground sm:block">
                  {item.description}
                </p>
                <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <PriceFcfa amount={item.priceFcfa} className="text-base font-bold sm:text-lg" />
                  {item.isDemo && <TransparencyBadge />}
                </span>
              </Link>
            </li>
          ))}
          {cuts.length === 0 &&
            CUTS.map((item) => (
              <li className="border-r border-b border-border p-3 sm:p-5" key={item.styleId}>
                <span className="flex h-36 justify-center sm:h-60">
                  <TeeSilhouetteSvg className={TINT} hex={hex} styleId={item.styleId} />
                </span>
                <h3 className="mt-4 text-lg font-bold sm:text-xl">{item[locale]}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t.notOnSale}</p>
              </li>
            ))}
        </ul>
        {cuts.length > 0 && (
          <div className="mt-4">
            <TextLink href={catalogue}>{home.shop}</TextLink>
          </div>
        )}
      </section>

      <section className="grid gap-6 py-16 lg:grid-cols-[1fr_2fr] lg:gap-12">
        <h2 className="text-2xl font-bold tracking-tight">{home.howTitle}</h2>
        <ol className="divide-y divide-border border-y border-border">
          {home.steps.map((step, index) => (
            <li className="grid gap-x-6 py-4 sm:grid-cols-[10rem_1fr]" key={step.title}>
              <p className="text-base font-bold">
                {index + 1}. {step.title}
              </p>
              <p className="text-base">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className={cn(BLEED, "-mb-8 grid md:grid-cols-2")}>
        <section className="flex flex-col items-start gap-4 bg-primary px-4 py-8 text-primary-foreground sm:px-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t.blogTitle}</h2>
            <p className="mt-1 text-base">{t.blogSub}</p>
          </div>
          <TextLink href={`/${locale}/blog`}>{t.blogCta}</TextLink>
        </section>
        <section className="flex flex-col items-start gap-4 border-b border-background/25 bg-foreground px-4 py-8 text-background sm:px-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t.studioTitle}</h2>
            <p className="mt-1 text-base">{t.studioSub}</p>
          </div>
          <StudioLink locale={locale} />
        </section>
      </div>
    </div>
  )
}

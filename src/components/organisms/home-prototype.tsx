"use client"

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import { buttonVariants } from "@/components/atoms/button"
import { ColorSwatch } from "@/components/atoms/color-swatch"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { StudioLink } from "@/components/molecules/studio-link"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import {
  PROTOTYPE_COLORS as COLORS,
  PROTOTYPE_POSTS as POSTS,
  PROTOTYPE_PRODUCTS as PRODUCTS,
} from "@/lib/home-prototype-data"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { cn } from "@/lib/utils"

/**
 * Prototype ui-five-variants : cinq variantes de l'accueil, commutables via `?variant=A` à `E`
 * sur /fr (jamais en production). Jetable : à réécrire une fois le choix fait.
 */
const VARIANT_KEYS = ["A", "B", "C", "D", "E"] as const
type VariantKey = (typeof VARIANT_KEYS)[number]

export const HOME_VARIANT_NAMES: Record<VariantKey, string> = {
  A: "Rayon",
  B: "Cabine",
  C: "Affiche",
  D: "Parcours",
  E: "Comparateur",
}

const { brand, home } = getDictionary("fr")
const LEAD = "Coton dense, coupes franches, couleurs validées une à une."
const BLOG = {
  title: "Guides de coupe et grammage",
  sub: "Col rond & Classique · Oversize · Polo",
  cta: "Lire les guides",
}
/** Annule les marges du gabarit : les bandeaux touchent l'en-tête, le pied de page et les bords. */
const BLEED = "-mx-4 px-4 sm:-mx-6 sm:px-6"
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const TINT =
  "[&_path]:transition-[fill] [&_path]:duration-[var(--duration-medium)] motion-reduce:[&_path]:transition-none"

type Color = (typeof COLORS)[number]
type Product = (typeof PRODUCTS)[number]

const productHref = (product: Product) => `/fr/produits/${product.slug}`

function Cta({
  children,
  className,
  href,
  onDark = false,
}: {
  children: React.ReactNode
  className?: string
  href: string
  onDark?: boolean
}) {
  return (
    <Link
      className={cn(
        buttonVariants({ size: "touch" }),
        onDark &&
          "border-primary bg-primary text-primary-foreground hover:shadow-[4px_4px_0_0_var(--background)] focus-visible:outline-primary",
        className,
      )}
      href={href}
    >
      {children}
    </Link>
  )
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

/** Couleurs validées ; `names` écrit chaque appellation, sinon seule la couleur choisie est dite. */
function Colors({
  color,
  names = false,
  onChange,
}: {
  color: Color
  names?: boolean
  onChange: (color: Color) => void
}) {
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="mb-2 text-sm font-semibold">Couleur : {color.label}</legend>
      {COLORS.map((item) => (
        <button
          aria-label={names ? undefined : item.label}
          aria-pressed={item.id === color.id}
          className={cn(
            "flex min-h-11 min-w-11 items-center justify-center gap-2 border-2 bg-background text-sm font-semibold text-foreground",
            names && "px-3",
            item.id === color.id ? "border-foreground" : "border-border hover:border-input",
            FOCUS,
          )}
          key={item.id}
          onClick={() => onChange(item)}
          type="button"
        >
          <ColorSwatch
            className="border-input"
            decorative
            hex={item.hex}
            label={item.label}
            size={names ? "sm" : "md"}
          />
          {names && item.label}
        </button>
      ))}
    </fieldset>
  )
}

/** A : la marchandise d'abord. Les quatre coupes sont en rayon dès le premier écran. */
function VariantA() {
  const [color, setColor] = useState<Color>(COLORS[2])
  return (
    <div>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{brand}</h1>
          <p className="mt-2 text-base sm:text-lg">{LEAD}</p>
        </div>
        <Colors color={color} onChange={setColor} />
      </div>

      <ul className="mt-6 grid grid-cols-2 border-t-2 border-l border-t-foreground border-l-border lg:grid-cols-4">
        {PRODUCTS.map((product) => (
          <li className="border-r border-b border-border" key={product.slug}>
            <Link
              className={cn(
                "group flex h-full flex-col p-3 hover:bg-muted sm:p-5",
                FOCUS,
                "focus-visible:-outline-offset-2",
              )}
              href={productHref(product)}
            >
              <span className="flex h-36 justify-center sm:h-60">
                <TeeSilhouetteSvg
                  className={TINT}
                  hex={color.hex}
                  materialId={product.material}
                  styleId={product.styleId}
                />
              </span>
              <h2 className="mt-4 text-lg font-bold underline-offset-4 group-hover:underline sm:text-xl">
                {product.cut}
              </h2>
              <p className="mt-1 hidden text-sm text-muted-foreground sm:block">
                {product.description}
              </p>
              <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                <PriceFcfa amount={product.price} className="text-base font-bold sm:text-lg" />
                <TransparencyBadge />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Cta className="mt-6 w-full sm:w-auto" href="/fr/catalogue">
        {home.shop}
      </Cta>

      <section className="mt-16 grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-12">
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

      <div className={cn(BLEED, "mt-16 -mb-8 grid p-0 sm:p-0 md:grid-cols-2")}>
        <section className="flex flex-col items-start gap-4 bg-primary px-4 py-8 text-primary-foreground sm:px-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{BLOG.title}</h2>
            <p className="mt-1 text-base">{BLOG.sub}</p>
          </div>
          <TextLink href="/fr/blog">{BLOG.cta}</TextLink>
        </section>
        <section className="flex flex-col items-start gap-4 border-b border-background/25 bg-foreground px-4 py-8 text-background sm:px-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Imaginez votre motif</h2>
            <p className="mt-1 text-base">Un aperçu, sans commande ni impression.</p>
          </div>
          <StudioLink locale="fr" />
        </section>
      </div>
    </div>
  )
}

/** B : une seule pièce, grande, que l'on essaie : coupe, couleur, prix, puis la fiche. */
function VariantB() {
  const [color, setColor] = useState<Color>(COLORS[3])
  const [product, setProduct] = useState<Product>(PRODUCTS[1])
  return (
    <div>
      <section
        className={cn(BLEED, "-mt-8 grid p-0 sm:p-0 lg:min-h-[38rem] lg:grid-cols-[1.15fr_1fr]")}
      >
        <div className="flex h-72 items-center justify-center bg-primary p-5 text-primary-foreground sm:h-96 lg:h-auto lg:p-10">
          <TeeSilhouetteSvg
            className={cn("max-h-[32rem] lg:h-auto lg:w-full", TINT)}
            hex={color.hex}
            label={`${product.name}, ${color.label}`}
            styleId={product.styleId}
          />
        </div>
        <div className="flex flex-col justify-center gap-6 px-4 py-7 sm:px-6 lg:px-10">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{brand}</h1>
            <p className="mt-2 text-base sm:text-lg">{LEAD}</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Coupe</legend>
            <div className="grid grid-cols-2 border-t border-l border-input">
              {PRODUCTS.map((item) => (
                <button
                  aria-pressed={item === product}
                  className={cn(
                    "min-h-12 border-r border-b border-input px-3 text-left text-base font-semibold",
                    item === product ? "bg-foreground text-background" : "hover:bg-muted",
                    FOCUS,
                  )}
                  key={item.slug}
                  onClick={() => setProduct(item)}
                  type="button"
                >
                  {item.cut}
                </button>
              ))}
            </div>
          </fieldset>
          <Colors color={color} onChange={setColor} />
          <div aria-live="polite" className="border-t border-border pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">{product.name}</h2>
              <TransparencyBadge />
            </div>
            <p className="mt-1 text-base">{product.description}</p>
            <p className="mt-3 text-2xl font-bold">
              <PriceFcfa amount={product.price} />
            </p>
          </div>
          <div className="flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-center">
            <Cta href={productHref(product)}>Choisir ma taille</Cta>
            <TextLink href="/fr/catalogue">{home.shop}</TextLink>
          </div>
        </div>
      </section>

      <section className={cn(BLEED, "bg-foreground py-10 text-background")}>
        <h2 className="text-2xl font-bold tracking-tight">{home.howTitle}</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-10">
          {home.steps.map((step, index) => (
            <li key={step.title}>
              <p className="text-lg font-bold">
                {index + 1}. {step.title}
              </p>
              <p className="mt-1 text-base">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8">
          <StudioLink locale="fr" />
        </div>
      </section>

      <section className="flex flex-col gap-3 py-12 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{BLOG.title}</h2>
          <p className="mt-1 text-base">{BLOG.sub}</p>
        </div>
        <TextLink href="/fr/blog">{BLOG.cta}</TextLink>
      </section>
    </div>
  )
}

/** C : une affiche. Le nom occupe l'écran, la pièce passe devant, le reste est typographique. */
function VariantC() {
  const [color, setColor] = useState<Color>(COLORS[1])
  return (
    <div>
      <section
        className={cn(BLEED, "relative -mt-8 overflow-hidden bg-primary pt-6 pb-8 sm:pt-10")}
      >
        <h1 aria-label={brand} className="text-primary-foreground">
          <svg aria-hidden="true" className="block w-full" viewBox="0 0 1000 440">
            {["ZAMBIA", "STORE"].map((word, index) => (
              <text
                className="fill-current font-sans font-extrabold"
                fontSize="270"
                key={word}
                lengthAdjust="spacingAndGlyphs"
                textLength="1000"
                x="0"
                y={200 + index * 226}
              >
                {word}
              </text>
            ))}
          </svg>
        </h1>
        <div className="relative z-10 mx-auto -mt-[14%] h-72 w-fit text-foreground sm:-mt-[16%] sm:h-[26rem] lg:h-[34rem]">
          <TeeSilhouetteSvg
            className={TINT}
            hex={color.hex}
            label={`Tee-shirt oversize, ${color.label}`}
            styleId="oversize"
          />
        </div>
        <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-[24ch] text-xl font-bold text-balance sm:text-2xl">{LEAD}</p>
          <Colors color={color} onChange={setColor} />
          <Cta href="/fr/catalogue">{home.shop}</Cta>
        </div>
      </section>

      <section className="py-14">
        <h2 className="mb-4 text-2xl font-bold tracking-tight">Choisir par coupe</h2>
        <ul className="border-t-2 border-foreground">
          {PRODUCTS.map((product) => (
            <li className="border-b border-border" key={product.slug}>
              <Link
                className={cn(
                  "group grid grid-cols-[1fr_auto] items-center gap-x-4 py-4 hover:bg-foreground hover:text-background sm:px-4",
                  FOCUS,
                )}
                href={productHref(product)}
              >
                <span className="text-4xl font-bold tracking-tight sm:text-6xl">{product.cut}</span>
                <span className="flex flex-col items-end gap-1">
                  <PriceFcfa amount={product.price} className="text-lg font-bold" />
                  <span className="bg-background text-foreground">
                    <TransparencyBadge />
                  </span>
                </span>
                <span className="col-span-2 mt-1 text-base">{product.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        className={cn(BLEED, "grid gap-10 bg-foreground py-12 text-background lg:grid-cols-2")}
      >
        <div className="flex flex-col items-start gap-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{home.howTitle}</h2>
          <StudioLink locale="fr" />
        </div>
        <ol className="space-y-5">
          {home.steps.map((step, index) => (
            <li key={step.title}>
              <p className="text-xl font-bold">
                {index + 1}. {step.title}
              </p>
              <p className="text-base">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="py-14">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{BLOG.title}</h2>
        <p className="mt-2 text-base">{BLOG.sub}</p>
        <TextLink href="/fr/blog">{BLOG.cta}</TextLink>
      </section>
    </div>
  )
}

/** D : la page est le mode d'emploi. Chaque étape contient ce qu'il faut pour la faire. */
function VariantD() {
  const [color, setColor] = useState<Color>(COLORS[1])
  const [compose, pay, track] = home.steps
  const rail = "grid gap-5 border-t-2 border-foreground py-10 lg:grid-cols-[18rem_1fr] lg:gap-12"
  const heading = "text-3xl font-bold tracking-tight sm:text-4xl"
  return (
    <div>
      <section className={cn(BLEED, "-mt-8 mb-10 bg-foreground py-10 text-background sm:py-14")}>
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{brand}</h1>
        <p className="mt-3 max-w-prose text-lg">{LEAD} Trois étapes, sans créer de compte.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Cta href="/fr/catalogue" onDark>
            {home.shop}
          </Cta>
          <StudioLink locale="fr" />
        </div>
      </section>

      <h2 className="mb-5 text-base font-semibold">{home.howTitle}</h2>
      <ol>
        <li className={rail}>
          <div>
            <h3 className={heading}>1. {compose?.title}</h3>
            <p className="mt-2 text-base">{compose?.body}</p>
          </div>
          <div className="min-w-0 space-y-5">
            <Colors color={color} names onChange={setColor} />
            <ul className="grid gap-px border border-border bg-border sm:grid-cols-2">
              {PRODUCTS.map((product) => (
                <li className="bg-background" key={product.slug}>
                  <Link
                    className={cn("flex h-full items-center gap-4 p-4 hover:bg-muted", FOCUS)}
                    href={productHref(product)}
                  >
                    <span className="size-20 shrink-0">
                      <TeeSilhouetteSvg
                        className={TINT}
                        hex={color.hex}
                        styleId={product.styleId}
                      />
                    </span>
                    <span className="space-y-1">
                      <span className="block text-lg font-bold">{product.cut}</span>
                      <PriceFcfa amount={product.price} className="block text-base" />
                      <TransparencyBadge />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </li>
        <li className={rail}>
          <div>
            <h3 className={heading}>2. {pay?.title}</h3>
            <p className="mt-2 text-base">{pay?.body}</p>
          </div>
          <div>
            <ul className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
              {["Wave", "Orange Money", "MTN MoMo", "Virement"].map((method) => (
                <li
                  className="flex min-h-20 items-center bg-background p-4 text-lg font-bold"
                  key={method}
                >
                  {method}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-base">
              Aucun paiement n&apos;est débité en ligne ; la validation est manuelle.
            </p>
          </div>
        </li>
        <li className={rail}>
          <div>
            <h3 className={heading}>3. {track?.title}</h3>
            <p className="mt-2 text-base">{track?.body}</p>
          </div>
          <div>
            <ol className="grid grid-cols-3 text-base font-semibold">
              {["Reçue", "Validée", "En suivi"].map((status, index) => (
                <li className="border-t-4 border-foreground pt-3" key={status}>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "-mt-[1.375rem] mb-3 block size-4 border-2 border-foreground",
                      index === 0 ? "bg-primary" : "bg-background",
                    )}
                  />
                  {status}
                </li>
              ))}
            </ol>
            <div className="mt-4">
              <TextLink href="/fr/suivi">Suivre ma commande</TextLink>
            </div>
          </div>
        </li>
      </ol>

      <section
        className={cn(
          BLEED,
          "-mb-8 flex flex-col gap-3 bg-primary py-8 text-primary-foreground sm:flex-row sm:items-center sm:justify-between",
        )}
      >
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{BLOG.title}</h2>
          <p className="mt-1 text-base">{BLOG.sub}</p>
        </div>
        <TextLink href="/fr/blog">{BLOG.cta}</TextLink>
      </section>
    </div>
  )
}

/** E : l'aide au choix. Deux coupes face à face, les mêmes questions, puis les guides. */
function VariantE() {
  const [color, setColor] = useState<Color>(COLORS[2])
  const [slugs, setSlugs] = useState<[string, string]>([PRODUCTS[0].slug, PRODUCTS[1].slug])
  const pair = slugs.map((slug) => PRODUCTS.find((item) => item.slug === slug) ?? PRODUCTS[0])
  const facts = [
    { label: "Allure", key: "fit" },
    { label: "Matière", key: "material" },
    { label: "Tailles", key: "sizes" },
  ] as const
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{brand}</h1>
          <p className="mt-2 text-base sm:text-lg">{LEAD}</p>
        </div>
        <Cta href="/fr/catalogue">{home.shop}</Cta>
      </div>

      <section className="mt-8 border-2 border-foreground">
        <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <h2 className="text-2xl font-bold tracking-tight">Comparer deux coupes</h2>
          <Colors color={color} onChange={setColor} />
        </div>
        <div className="grid grid-cols-2 divide-x divide-border">
          {pair.map((product, side) => (
            <div
              className="flex min-w-0 flex-col p-3 sm:p-6"
              // biome-ignore lint/suspicious/noArrayIndexKey: les deux côtés sont fixes
              key={side}
            >
              <label className="text-sm font-semibold" htmlFor={`home-cut-${side}`}>
                {side === 0 ? "Première coupe" : "Seconde coupe"}
              </label>
              <select
                className={cn(
                  "mt-2 h-12 w-full border border-input bg-background px-2 text-base font-bold",
                  FOCUS,
                )}
                id={`home-cut-${side}`}
                onChange={(event) => {
                  const next = event.target.value
                  setSlugs(([left, right]) => (side === 0 ? [next, right] : [left, next]))
                }}
                value={product.slug}
              >
                {PRODUCTS.map((item) => (
                  <option
                    disabled={item.slug === slugs[1 - side]}
                    key={item.slug}
                    value={item.slug}
                  >
                    {item.cut}
                  </option>
                ))}
              </select>
              <div className="my-4 flex h-36 justify-center sm:h-72">
                <TeeSilhouetteSvg className={TINT} hex={color.hex} styleId={product.styleId} />
              </div>
              <dl className="space-y-3">
                {facts.map((fact) => (
                  <div className="min-h-[4.5rem] sm:min-h-0" key={fact.key}>
                    <dt className="text-sm text-muted-foreground">{fact.label}</dt>
                    <dd className="text-base font-semibold">{product[fact.key]}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-auto space-y-3 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <PriceFcfa amount={product.price} className="text-lg font-bold sm:text-2xl" />
                  <TransparencyBadge />
                </div>
                <Cta className="w-full px-2" href={productHref(product)}>
                  Choisir<span className="sr-only"> : {product.cut}</span>
                </Cta>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 py-14 lg:grid-cols-[1fr_2fr] lg:gap-12">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{BLOG.title}</h2>
          <p className="mt-1 text-base">{BLOG.sub}</p>
          <TextLink href="/fr/blog">{BLOG.cta}</TextLink>
        </div>
        <ul className="divide-y divide-border border-y border-border">
          {POSTS.map((post) => (
            <li key={post.slug}>
              <Link className={cn("group block py-4", FOCUS)} href={`/fr/blog/${post.slug}`}>
                <h3 className="text-lg font-bold underline-offset-4 group-hover:underline">
                  {post.title}
                </h3>
                <p className="mt-1 text-base">{post.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        className={cn(
          BLEED,
          "-mb-8 flex flex-col gap-6 border-b border-background/25 bg-foreground py-10 text-background",
        )}
      >
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-bold tracking-tight">{home.howTitle}</h2>
          <StudioLink locale="fr" />
        </div>
        <ol className="grid gap-5 md:grid-cols-3 md:gap-10">
          {home.steps.map((step, index) => (
            <li key={step.title}>
              <p className="text-lg font-bold">
                {index + 1}. {step.title}
              </p>
              <p className="text-base">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

const VARIANTS = { A: VariantA, B: VariantB, C: VariantC, D: VariantD, E: VariantE }

/** Accueil demandé par l'URL, avec le commutateur flottant ; sinon `children` (accueil actuel). */
export function HomePrototype({ children }: { children: React.ReactNode }) {
  const requested = useSearchParams().get("variant")?.toUpperCase()
  const variant = VARIANT_KEYS.find((key) => key === requested)

  const move = useCallback(
    (offset: number) => {
      if (!variant) return
      const index = VARIANT_KEYS.indexOf(variant) + offset + VARIANT_KEYS.length
      const next = new URLSearchParams(window.location.search)
      next.set("variant", VARIANT_KEYS[index % VARIANT_KEYS.length] ?? variant)
      window.history.replaceState(null, "", `?${next}`)
      window.scrollTo(0, 0)
    },
    [variant],
  )

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target?.closest("input, textarea, select, [contenteditable]")) return
      if (event.key === "ArrowRight") move(1)
      if (event.key === "ArrowLeft") move(-1)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [move])

  if (!variant) return children

  const Variant = VARIANTS[variant]
  const arrow =
    "flex size-11 items-center justify-center hover:bg-background/20 focus-visible:outline-2 focus-visible:outline-primary"
  return (
    <>
      <Variant />
      <nav
        aria-label="Commutateur de variantes (prototype)"
        className="fixed bottom-2 left-1/2 z-40 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-1 border border-background/40 bg-foreground p-1 text-background"
      >
        <button
          aria-label="Variante précédente"
          className={arrow}
          onClick={() => move(-1)}
          type="button"
        >
          <HugeiconsIcon aria-hidden="true" icon={ArrowLeft01Icon} strokeWidth={2} />
        </button>
        <span className="px-1 text-center text-sm font-bold whitespace-nowrap">
          {variant} ({HOME_VARIANT_NAMES[variant]})
        </span>
        <button
          aria-label="Variante suivante"
          className={arrow}
          onClick={() => move(1)}
          type="button"
        >
          <HugeiconsIcon aria-hidden="true" icon={ArrowRight01Icon} strokeWidth={2} />
        </button>
      </nav>
    </>
  )
}

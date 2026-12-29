"use client"

import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  DeliveryTruck01Icon,
  ShoppingCart01Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import { FormField } from "@/components/molecules/form-field"
import { cn } from "@/lib/utils"

/**
 * Prototype ui-five-variants : cinq variantes du pied de page, commutables via `?variant=A` à `E`
 * sur toutes les pages /fr (jamais en production). Jetable : à réécrire une fois le choix fait.
 */
const VARIANT_KEYS = ["A", "B", "C", "D", "E"] as const
type VariantKey = (typeof VARIANT_KEYS)[number]

const NAMES: Record<VariantKey, string> = {
  A: "Plan du site",
  B: "Suivi d'abord",
  C: "Enseigne",
  D: "Infos pratiques",
  E: "Parcours",
}
const RECOMMENDED: VariantKey = "B"

const LINKS = {
  catalogue: { label: "Catalogue", href: "/fr/catalogue" },
  studio: { label: "Studio (simulé)", href: "/fr/studio" },
  panier: { label: "Panier", href: "/fr/panier" },
  suivi: { label: "Suivre ma commande", href: "/fr/suivi" },
  sav: { label: "Service après-vente (SAV)", href: "/fr/sav" },
  blog: { label: "Blog", href: "/fr/blog" },
  admin: { label: "Administration", href: "/admin" },
}
type LinkId = keyof typeof LINKS

/** Coordonnées fictives : toujours affichées avec le badge DÉMO. */
const DEMO = {
  phone: "+225 07 00 00 00 10",
  hours: "Lundi à samedi, 9 h à 18 h",
  pickup: "Cocody, Abidjan",
  delivery: "24 à 72 h à Abidjan",
}
const PAYMENT_NOTE = "Aucun paiement n'est débité en ligne ; la validation est manuelle."
const COPYRIGHT = "ZAMBIA STORE. Tous droits réservés."
const WRAP = "mx-auto max-w-6xl px-4 sm:px-6"

function FooterLink({ id, className }: { id: LinkId; className?: string }) {
  return (
    <Link
      className={cn(
        "inline-flex min-h-11 items-center text-base underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-current",
        className,
      )}
      href={LINKS[id].href}
    >
      {LINKS[id].label}
    </Link>
  )
}

function LinkRow({ ids, className }: { ids: readonly LinkId[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-6", className)}>
      {ids.map((id) => (
        <li key={id}>
          <FooterLink className="text-sm font-semibold" id={id} />
        </li>
      ))}
    </ul>
  )
}

/** A : tout le site en colonnes, pour qui cherche une page précise. */
function VariantA() {
  const columns: readonly { title: string; ids: readonly LinkId[] }[] = [
    { title: "Boutique", ids: ["catalogue", "studio", "panier"] },
    { title: "Commande", ids: ["suivi", "sav"] },
    { title: "Maison", ids: ["blog", "admin"] },
  ]
  return (
    <footer className="border-t-2 border-foreground bg-background">
      <div className={cn(WRAP, "grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-4")}>
        {columns.map((column) => (
          <nav aria-label={column.title} key={column.title}>
            <h2 className="mb-2 text-base font-bold">{column.title}</h2>
            <ul>
              {column.ids.map((id) => (
                <li key={id}>
                  <FooterLink className="py-2 leading-snug" id={id} />
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <section className="col-span-2 space-y-2 lg:col-span-1">
          <h2 className="flex flex-wrap items-center gap-2 text-base font-bold">
            Contact <TransparencyBadge />
          </h2>
          <p className="pt-1 text-base tabular-nums">{DEMO.phone}</p>
          <p className="text-base">{DEMO.hours}</p>
          <p className="text-base">Retrait : {DEMO.pickup}</p>
        </section>
      </div>
      <div className="border-t border-border">
        <div className={cn(WRAP, "flex flex-wrap justify-between gap-x-6 gap-y-1 py-4 text-sm")}>
          <p className="font-semibold">{COPYRIGHT}</p>
          <p>{PAYMENT_NOTE}</p>
        </div>
      </div>
    </footer>
  )
}

/** B : l'action la plus attendue après un achat, un seul champ, tout de suite. */
function VariantB() {
  const [order, setOrder] = useState("")
  return (
    <footer className="bg-foreground text-background">
      <div className={cn(WRAP, "grid gap-8 py-12 lg:grid-cols-2 lg:items-end lg:gap-16 lg:py-16")}>
        <div className="space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            Où en est votre commande ?
          </h2>
          <p className="max-w-prose text-base">
            Votre numéro figure sur le reçu. Le code de suivi sera demandé ensuite.
          </p>
        </div>
        {/* Simple navigation vers /fr/suivi?order=… : aucune donnée n'est enregistrée. */}
        <form
          action="/fr/suivi"
          className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"
          method="get"
        >
          <FormField
            controlClassName="border-background bg-background text-foreground focus-visible:ring-2 focus-visible:ring-primary"
            id="footer-order"
            label="Numéro de commande"
            name="order"
            onValueChange={setOrder}
            placeholder="ZB-2026-0042"
            required
            value={order}
          />
          <Button
            className="border-primary bg-primary text-primary-foreground hover:shadow-[4px_4px_0_0_var(--background)] focus-visible:outline-primary"
            size="touch"
            type="submit"
          >
            Suivre ma commande
          </Button>
        </form>
      </div>
      <div className="border-t border-background/25">
        <div className={cn(WRAP, "space-y-3 py-6")}>
          <LinkRow ids={["catalogue", "studio", "sav", "blog", "admin"]} />
          <p className="text-sm">
            {COPYRIGHT} {PAYMENT_NOTE}
          </p>
        </div>
      </div>
    </footer>
  )
}

/** C : le nom en pleine largeur signe la page ; les liens se réduisent à une ligne. */
function VariantC() {
  return (
    <footer className="overflow-hidden bg-primary text-primary-foreground">
      <div className={cn(WRAP, "pt-8")}>
        <LinkRow
          className="lg:justify-between"
          ids={["catalogue", "studio", "suivi", "sav", "blog", "admin"]}
        />
        <svg
          aria-label="ZAMBIA STORE"
          className="mt-8 block w-full"
          role="img"
          viewBox="0 0 1000 118"
        >
          <text
            className="fill-current font-sans font-extrabold"
            fontSize="136"
            lengthAdjust="spacingAndGlyphs"
            textLength="1000"
            x="0"
            y="108"
          >
            ZAMBIA STORE
          </text>
        </svg>
        <p className="border-t-2 border-foreground py-4 text-sm font-medium">
          Tous droits réservés. {PAYMENT_NOTE}
        </p>
      </div>
    </footer>
  )
}

/** D : un registre question, réponse, action ; on lit sans ouvrir une autre page. */
function VariantD() {
  const rows: readonly { term: string; detail: string; link?: LinkId; demo?: boolean }[] = [
    { term: "Paiement", detail: PAYMENT_NOTE },
    { term: "Livraison", detail: DEMO.delivery, link: "suivi", demo: true },
    { term: "Point de retrait", detail: `${DEMO.pickup}. ${DEMO.hours}.`, demo: true },
    { term: "Un problème ?", detail: DEMO.phone, link: "sav", demo: true },
  ]
  return (
    <footer className="bg-muted">
      <div className={cn(WRAP, "py-12")}>
        <h2 className="mb-6 text-2xl font-bold tracking-tight">Bon à savoir</h2>
        <dl className="border-t border-foreground">
          {rows.map((row) => (
            <div
              className="grid gap-x-8 gap-y-1 border-b border-input/40 py-4 sm:grid-cols-[12rem_1fr_auto] sm:items-center"
              key={row.term}
            >
              <dt className="text-base font-bold">{row.term}</dt>
              <dd className="flex flex-wrap items-center gap-2 text-base tabular-nums">
                {row.detail} {row.demo && <TransparencyBadge />}
              </dd>
              {row.link && (
                <dd>
                  <FooterLink className="font-semibold underline" id={row.link} />
                </dd>
              )}
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6">
          <p className="py-3 text-sm font-semibold">{COPYRIGHT}</p>
          <LinkRow ids={["catalogue", "studio", "blog", "admin"]} />
        </div>
      </div>
    </footer>
  )
}

/** E : le chemin d'un achat, de gauche à droite ; chaque étape mène à sa page. */
function VariantE() {
  const steps = [
    {
      icon: ShoppingCart01Icon,
      title: "Choisir",
      body: "Coupe, couleur et taille, sans créer de compte.",
      link: "catalogue",
    },
    {
      icon: Wallet01Icon,
      title: "Payer, puis envoyer la preuve",
      body: PAYMENT_NOTE,
      link: "panier",
    },
    {
      icon: DeliveryTruck01Icon,
      title: "Suivre",
      body: "Numéro de commande et code de suivi suffisent.",
      link: "suivi",
    },
  ] as const
  return (
    <footer className="border-t border-border bg-background">
      <div className={cn(WRAP, "py-12")}>
        <h2 className="mb-8 text-2xl font-bold tracking-tight">Votre commande, étape par étape</h2>
        <ol className="grid lg:grid-cols-3">
          {steps.map((step, index) => (
            <li
              className="relative grid grid-cols-[3rem_1fr] gap-x-4 pb-8 last:pb-0 lg:grid-cols-1 lg:gap-y-4 lg:pr-8 lg:pb-0"
              key={step.title}
            >
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-12 bottom-0 left-[1.4375rem] w-0.5 bg-foreground lg:top-[1.4375rem] lg:right-0 lg:bottom-auto lg:left-12 lg:h-0.5 lg:w-auto"
                />
              )}
              <span className="flex size-12 items-center justify-center bg-foreground text-primary">
                <HugeiconsIcon
                  aria-hidden="true"
                  className="size-6"
                  icon={step.icon}
                  strokeWidth={2}
                />
              </span>
              <div>
                <h3 className="text-lg font-bold">{step.title}</h3>
                <p className="mt-1 max-w-[36ch] text-base">{step.body}</p>
                <FooterLink className="font-semibold underline" id={step.link} />
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="bg-foreground text-background">
        <div className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-6 py-3")}>
          <p className="py-2 text-sm font-semibold">{COPYRIGHT}</p>
          <LinkRow ids={["sav", "studio", "blog", "admin"]} />
        </div>
      </div>
    </footer>
  )
}

const VARIANTS = { A: VariantA, B: VariantB, C: VariantC, D: VariantD, E: VariantE }

/** Pied de page demandé par l'URL, avec le commutateur flottant ; sinon `fallback`. */
export function FooterPrototype({ fallback }: { fallback: React.ReactNode }) {
  const searchParams = useSearchParams()
  const requested = searchParams.get("variant")?.toUpperCase()
  const variant = VARIANT_KEYS.find((key) => key === requested)
  const root = useRef<HTMLDivElement>(null)

  const move = useCallback(
    (offset: number) => {
      if (!variant) return
      const index = VARIANT_KEYS.indexOf(variant) + offset + VARIANT_KEYS.length
      const next = new URLSearchParams(window.location.search)
      next.set("variant", VARIANT_KEYS[index % VARIANT_KEYS.length] ?? variant)
      window.history.replaceState(null, "", `?${next}`)
    },
    [variant],
  )

  // Le pied de page est sous la ligne de flottaison : on y descend à chaque changement.
  useEffect(() => {
    if (variant) root.current?.scrollIntoView({ block: "end" })
  }, [variant])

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

  if (!variant) return fallback

  const Variant = VARIANTS[variant]
  const arrow =
    "flex size-11 items-center justify-center hover:bg-background/20 focus-visible:outline-2 focus-visible:outline-primary"
  return (
    <div className="pb-16" ref={root}>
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
          {variant} ({NAMES[variant]})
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
    </div>
  )
}

/** Aperçu des cinq variantes dans /design-system. */
export function FooterPrototypeGallery() {
  const [variant, setVariant] = useState<VariantKey>(RECOMMENDED)
  const Variant = VARIANTS[variant]
  return (
    <div className="w-full min-w-0 space-y-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-semibold">Variante</legend>
        {VARIANT_KEYS.map((key) => (
          <button
            aria-pressed={key === variant}
            className={cn(
              "min-h-11 border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              key === variant
                ? "border-foreground bg-foreground text-background"
                : "border-input hover:bg-muted",
            )}
            key={key}
            onClick={() => setVariant(key)}
            type="button"
          >
            {key} ({NAMES[key]}){key === RECOMMENDED && ", recommandée"}
          </button>
        ))}
      </fieldset>
      <a
        className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
        href={`/fr?variant=${variant}`}
      >
        Ouvrir sur l&apos;accueil
      </a>
      <div className="overflow-hidden border border-border">
        <Variant />
      </div>
    </div>
  )
}

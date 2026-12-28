"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { buttonVariants } from "@/components/atoms/button"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import type { Locale } from "@/lib/i18n/config"

const COPY = {
  fr: {
    code: "404",
    title: "Cette pièce n'est plus en rayon.",
    lead: "La page que vous cherchez a peut-être été déplacée, retirée ou l'adresse comporte une faute de frappe.",
    home: "Retour à l'accueil",
    catalogue: "Voir le catalogue",
    tracking: "Suivi de commande",
    sav: "Service après-vente (SAV)",
    quickLinks: "Accès rapides",
    caption: "Coupe introuvable",
  },
  en: {
    code: "404",
    title: "This piece is off the rack.",
    lead: "The page you are looking for may have been moved, removed, or the address may contain a typo.",
    home: "Back to home",
    catalogue: "Browse catalog",
    tracking: "Order tracking",
    sav: "After-sales support",
    quickLinks: "Quick links",
    caption: "Cut not found",
  },
}

export type NotFoundViewProps = {
  /** Si omis, la langue est déduite du préfixe `/en` ou `/fr` de l'URL. */
  locale?: Locale
}

/**
 * Page 404 e-commerce sobre et contrastée, alignée sur globals.css et DESIGN.md.
 * Zéro couleur hexadécimale en dur ; silhouette TeeSilhouetteSvg réutilisée.
 */
export function NotFoundView({ locale }: NotFoundViewProps) {
  const pathname = usePathname() ?? ""
  const resolvedLocale: Locale = locale ?? (pathname.startsWith("/en") ? "en" : "fr")
  const t = COPY[resolvedLocale]

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-8 py-8 sm:py-14">
      <div className="grid gap-8 rounded-sm border-2 border-foreground bg-background p-6 sm:grid-cols-12 sm:items-center sm:p-10">
        <div className="flex flex-col items-center gap-3 sm:col-span-5">
          <div className="flex h-56 w-full max-w-xs items-center justify-center rounded-sm border border-border bg-muted/50 p-6">
            <TeeSilhouetteSvg hex="var(--muted)" materialId="coton_240" styleId="oversize" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t.caption}
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:col-span-7">
          <span className="inline-flex w-fit rounded-sm bg-foreground px-3 py-1 font-mono text-sm font-bold tracking-wider text-primary tabular-nums">
            {t.code}
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t.title}
          </h1>
          <p className="max-w-prose text-base text-muted-foreground">{t.lead}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              className={buttonVariants({
                className:
                  "min-h-12 bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90",
              })}
              href={`/${resolvedLocale}/catalogue`}
            >
              {t.catalogue}
            </Link>
            <Link
              className={buttonVariants({ variant: "outline", className: "min-h-12 px-5" })}
              href={`/${resolvedLocale}`}
            >
              {t.home}
            </Link>
          </div>
        </div>
      </div>

      <nav
        aria-label={t.quickLinks}
        className="flex flex-wrap items-center justify-center gap-4 border-t border-border pt-6 text-sm"
      >
        <Link
          className="inline-flex min-h-11 items-center font-medium text-accent-ink underline underline-offset-4 hover:text-foreground"
          href={`/${resolvedLocale}`}
        >
          {t.home}
        </Link>
        <Link
          className="inline-flex min-h-11 items-center font-medium text-accent-ink underline underline-offset-4 hover:text-foreground"
          href={`/${resolvedLocale}/catalogue`}
        >
          {t.catalogue}
        </Link>
        <Link
          className="inline-flex min-h-11 items-center font-medium text-accent-ink underline underline-offset-4 hover:text-foreground"
          href={`/${resolvedLocale}/suivi`}
        >
          {t.tracking}
        </Link>
        <Link
          className="inline-flex min-h-11 items-center font-medium text-accent-ink underline underline-offset-4 hover:text-foreground"
          href={`/${resolvedLocale}/sav`}
        >
          {t.sav}
        </Link>
      </nav>
    </section>
  )
}

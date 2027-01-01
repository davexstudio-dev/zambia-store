"use client"

import Link from "next/link"
import { Button } from "@/components/atoms/button"
import { setConsent, useConsent } from "@/lib/consent"
import type { Locale } from "@/lib/i18n/config"

const COPY = {
  fr: {
    label: "Consentement",
    title: "Vos données restent sur cet appareil",
    body: "Avec votre accord, le site garde ici votre panier, vos favoris, vos codes de suivi et le catalogue pour le hors ligne. Aucun traceur publicitaire.",
    locked: "Le panier, la commande, le suivi, le SAV et le studio demandent votre accord.",
    accept: "Accepter",
    refuse: "Seulement le catalogue",
    browse: "Voir le catalogue",
    loading: "Chargement…",
    withdraw: "Retirer mon consentement",
    withdrawNote:
      "Retirer efface de cet appareil le panier, les favoris, les codes de suivi et la copie hors ligne.",
  },
  en: {
    label: "Consent",
    title: "Your data stays on this device",
    body: "With your consent, the site keeps here your cart, favourites, tracking codes and the catalogue for offline use. No advertising tracker.",
    locked: "Cart, checkout, tracking, support and studio need your consent.",
    accept: "Accept",
    refuse: "Catalogue only",
    browse: "See the catalogue",
    loading: "Loading…",
    withdraw: "Withdraw my consent",
    withdrawNote:
      "Withdrawing erases the cart, favourites, tracking codes and offline copy from this device.",
  },
} satisfies Record<Locale, unknown>

/** Inline notice under the header, only until the visitor answers. It blocks nothing. */
export function ConsentBanner({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  if (useConsent() !== null) return null
  return (
    <section aria-label={t.label} className="border-b border-border bg-muted">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <p className="max-w-3xl text-sm">
          <strong className="block">{t.title}</strong>
          {t.body}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setConsent("granted")} size="touch-sm" type="button">
            {t.accept}
          </Button>
          <Button
            onClick={() => setConsent("refused")}
            size="touch-sm"
            type="button"
            variant="outline"
          >
            {t.refuse}
          </Button>
        </div>
      </div>
    </section>
  )
}

/** Stands where a locked feature would be. */
export function ConsentPrompt({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  return (
    <div className="flex max-w-xl flex-col items-start gap-3" data-slot="consent-prompt">
      <h2 className="text-xl font-bold">{t.title}</h2>
      <p className="text-base">{t.locked}</p>
      <p className="text-sm">{t.body}</p>
      <Button onClick={() => setConsent("granted")} size="touch" type="button">
        {t.accept}
      </Button>
      <Link
        className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
        href={`/${locale}/catalogue`}
      >
        {t.browse}
      </Link>
    </div>
  )
}

/** Way back from "Accept", on every public page. */
export function ConsentWithdraw({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  if (useConsent() !== "granted") return null
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-2 px-4 pb-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
      <p className="text-sm text-muted-foreground" id="consent-withdraw-note">
        {t.withdrawNote}
      </p>
      <Button
        aria-describedby="consent-withdraw-note"
        onClick={() => setConsent("refused")}
        size="touch-sm"
        type="button"
        variant="outline"
      >
        {t.withdraw}
      </Button>
    </div>
  )
}

/** The children are neither shown nor mounted until the visitor consents. */
export function ConsentGate({
  locale,
  title,
  children,
}: {
  locale: Locale
  /** Page heading kept while the feature is locked. */
  title: string
  children: React.ReactNode
}) {
  const consent = useConsent()
  if (consent === "granted") return children
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {consent === undefined ? (
        <output aria-busy="true" className="block text-sm text-muted-foreground">
          {COPY[locale].loading}
        </output>
      ) : (
        <ConsentPrompt locale={locale} />
      )}
    </div>
  )
}

"use client"

import { Button } from "@/components/atoms/button"
import type { Locale } from "@/lib/i18n/config"

const COPY = {
  fr: {
    title: "Une erreur est survenue",
    body: "La page n'a pas pu s'afficher. Aucune commande n'a été modifiée.",
    retry: "Réessayer",
    home: "Retour à la boutique",
  },
  en: {
    title: "Something went wrong",
    body: "This page could not be displayed. No order was changed.",
    retry: "Try again",
    home: "Back to the shop",
  },
} satisfies Record<Locale, unknown>

/** Recovery screen of the error boundaries: it never shows the error itself. */
export function ErrorView({ locale, onRetry }: { locale: Locale; onRetry: () => void }) {
  const t = COPY[locale]
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 py-12" role="alert">
      <h1 className="text-3xl font-bold tracking-tight text-balance">{t.title}</h1>
      <p className="text-base">{t.body}</p>
      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={onRetry} size="touch" type="button">
          {t.retry}
        </Button>
        {/* A full page load: the client router may be what failed. */}
        <a
          className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
          href={`/${locale}`}
        >
          {t.home}
        </a>
      </div>
    </div>
  )
}

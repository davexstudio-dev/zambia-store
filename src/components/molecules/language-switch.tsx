"use client"

import { usePathname } from "next/navigation"

import type { Locale } from "@/lib/i18n/config"

export const LOCALE_COOKIE = "zambia-locale"

const LABELS = { fr: "Switch to English", en: "Passer en français" }

/** Keeps the current page and remembers the choice for later visits to unprefixed addresses. */
export function LanguageSwitch({ locale }: { locale: Locale }) {
  const other: Locale = locale === "fr" ? "en" : "fr"
  const pathname = usePathname() ?? `/${locale}`
  const target = pathname.replace(/^\/(fr|en)(?=\/|$)/, `/${other}`)

  return (
    <a
      aria-label={LABELS[locale]}
      className="flex min-h-11 min-w-11 items-center justify-center rounded-sm px-2 text-xs font-semibold text-accent-ink hover:bg-accent"
      href={target}
      hrefLang={other}
      lang={other}
      onClick={() => {
        // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing from some supported browsers
        document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`
      }}
    >
      {locale.toUpperCase()} | {other.toUpperCase()}
    </a>
  )
}

"use client"

import { usePathname } from "next/navigation"

import { readConsent } from "@/lib/consent"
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
      className="flex min-h-11 min-w-10 items-center justify-center rounded-sm px-1.5 text-xs font-semibold whitespace-nowrap text-accent-ink hover:bg-accent sm:min-w-11 sm:px-2"
      href={target}
      hrefLang={other}
      lang={other}
      onClick={() => {
        if (readConsent() !== "granted") return
        // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing from some supported browsers
        document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`
      }}
    >
      {locale.toUpperCase()} | {other.toUpperCase()}
    </a>
  )
}

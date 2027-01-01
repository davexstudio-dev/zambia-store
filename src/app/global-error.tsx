"use client"

import { ErrorView } from "@/components/organisms/error-view"
import type { Locale } from "@/lib/i18n/config"
import { htmlClassName } from "./fonts"
import "./globals.css"

/** Last resort, when a root layout fails: it replaces the whole document. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const locale: Locale =
    typeof window !== "undefined" && /^\/en(\/|$)/.test(window.location.pathname) ? "en" : "fr"
  return (
    <html className={htmlClassName} lang={locale}>
      <body className="min-h-screen bg-background px-4 text-foreground sm:px-6">
        <main>
          <ErrorView locale={locale} onRetry={reset} />
        </main>
      </body>
    </html>
  )
}

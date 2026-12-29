import Link from "next/link"

import type { Locale } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"

/** Pied de page public en place, tant que le choix entre les cinq variantes n'est pas fait. */
export function SiteFooter({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale)
  return (
    <footer className="border-t border-border bg-muted/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-medium text-foreground">{dict.footer.copyright}</p>
          <p className="text-xs">{dict.footer.demoNotice}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            className="flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
            href={`/${locale}/suivi`}
          >
            {dict.footer.trackOrder}
          </Link>
          <Link
            className="flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
            href={`/${locale}/sav`}
          >
            {dict.footer.support}
          </Link>
          <Link
            className="flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
            href="/admin"
          >
            {dict.nav.admin}
          </Link>
        </div>
      </div>
    </footer>
  )
}

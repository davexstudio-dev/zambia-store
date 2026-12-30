"use client"

import Form from "next/form"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Button } from "@/components/atoms/button"
import { FormField } from "@/components/molecules/form-field"
import type { Locale } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"

const WRAP = "mx-auto max-w-6xl px-4 sm:px-6"

/**
 * Pied de page public « Suivi d'abord » : un champ mène à /suivi avec le numéro prérempli.
 * Le bloc disparaît sur /suivi et /sav, qui ont déjà leur propre champ de suivi.
 */
export function SiteFooter({ locale }: { locale: Locale }) {
  const { footer, nav } = getDictionary(locale)
  const trackingPath = `/${locale}/suivi`
  const supportPath = `/${locale}/sav`
  const pathname = usePathname()
  const showTracking = pathname !== trackingPath && pathname !== supportPath
  const links = [
    { href: `/${locale}/catalogue`, label: nav.catalogue },
    { href: `/${locale}/studio`, label: footer.studio },
    { href: supportPath, label: footer.support },
    { href: `/${locale}/blog`, label: "Blog" },
    { href: "/admin", label: nav.admin },
  ]
  return (
    <footer className="bg-foreground text-background">
      {showTracking && (
        <div className="border-b border-background/25">
          <div
            className={`${WRAP} grid gap-8 py-12 lg:grid-cols-2 lg:items-end lg:gap-16 lg:py-16`}
          >
            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                {footer.trackTitle}
              </h2>
              <p className="max-w-prose text-base">{footer.trackHint}</p>
            </div>
            <Form action={trackingPath} className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <FormField
                controlClassName="border-background bg-background text-foreground focus-visible:ring-2 focus-visible:ring-primary"
                id="footer-order"
                label={footer.orderNumber}
                name="order"
                placeholder="ZB-2026-0042"
                required
              />
              <Button
                className="border-primary bg-primary text-primary-foreground hover:shadow-[4px_4px_0_0_var(--background)] focus-visible:outline-primary"
                size="touch"
                type="submit"
              >
                {footer.trackOrder}
              </Button>
            </Form>
          </div>
        </div>
      )}
      <div className={`${WRAP} space-y-3 py-6`}>
        <ul className="flex flex-wrap gap-x-6">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-current"
                href={link.href}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          {footer.copyright} {footer.demoNotice}
        </p>
      </div>
    </footer>
  )
}

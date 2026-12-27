"use client"

import { Menu01Icon, ShoppingCart01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import Link from "next/link"
import { Suspense, useState } from "react"
import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/atoms/sheet"
import { AudioPlayer } from "@/components/molecules/audio-player"
import { LanguageSwitch } from "@/components/molecules/language-switch"
import type { Locale } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { useHydrated } from "@/lib/use-hydrated"
import { useCartStore } from "@/stores/cart-store"

export type PublicTemplateProps = {
  locale: Locale
  children: React.ReactNode
}

/**
 * Gabarit public mobile-first (360 à 1280 px, aucune bulle flottante en bas).
 * En-tête compact avec marque graphique, lecteur audio, sélecteur FR | EN,
 * accès direct 1-tap Catalogue / Suivi / SAV sur mobile, et panier.
 */
export function PublicTemplate({ locale, children }: PublicTemplateProps) {
  const dict = getDictionary(locale)
  const hydrated = useHydrated()
  const cartItems = useCartStore((state) => state.items)
  const cartCount = hydrated ? cartItems.reduce((sum, item) => sum + item.quantity, 0) : 0
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-1 px-2 sm:gap-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    aria-label={dict.nav.menu}
                    className="min-h-11 min-w-10 shrink-0 md:hidden"
                    size="icon"
                    variant="ghost"
                  />
                }
              >
                <HugeiconsIcon aria-hidden="true" icon={Menu01Icon} strokeWidth={2} />
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetHeader>
                  <SheetTitle>{dict.brand}</SheetTitle>
                </SheetHeader>
                <nav className="mt-6 flex flex-col gap-2 px-2">
                  <Link
                    className="flex min-h-11 items-center rounded-sm px-3 text-sm font-medium hover:bg-accent"
                    href={`/${locale}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {dict.nav.home}
                  </Link>
                  <Link
                    className="flex min-h-11 items-center rounded-sm px-3 text-sm font-medium hover:bg-accent"
                    href={`/${locale}/catalogue`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {dict.nav.catalogue}
                  </Link>
                  <Link
                    className="flex min-h-11 items-center rounded-sm px-3 text-sm font-medium hover:bg-accent"
                    href={`/${locale}/blog`}
                    onClick={() => setMenuOpen(false)}
                  >
                    Blog
                  </Link>
                  <Link
                    className="flex min-h-11 items-center rounded-sm px-3 text-sm font-medium hover:bg-accent"
                    href={`/${locale}/studio`}
                    onClick={() => setMenuOpen(false)}
                  >
                    Studio
                  </Link>
                  <Link
                    className="flex min-h-11 items-center rounded-sm px-3 text-sm font-medium hover:bg-accent"
                    href={`/${locale}/suivi`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {dict.nav.trackOrder}
                  </Link>
                  <Link
                    className="flex min-h-11 items-center rounded-sm px-3 text-sm font-medium hover:bg-accent"
                    href={`/${locale}/sav`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {dict.nav.support}
                  </Link>
                  <Link
                    className="flex min-h-11 items-center rounded-sm px-3 text-sm font-medium hover:bg-accent"
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                  >
                    {dict.nav.admin}
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>

            <Link
              className="flex min-h-11 items-center gap-1.5 text-sm font-bold tracking-tight whitespace-nowrap text-accent-ink sm:gap-2 sm:text-base"
              href={`/${locale}`}
            >
              <svg aria-hidden="true" className="size-5 shrink-0" fill="none" viewBox="0 0 24 24">
                <rect className="fill-foreground" height="22" rx="2" width="22" x="1" y="1" />
                <path
                  className="stroke-primary"
                  d="M6.5 7.5 H17.5 L7.5 16.5 H17.5"
                  strokeLinecap="square"
                  strokeWidth="2.4"
                />
              </svg>
              <span>{dict.brand}</span>
            </Link>
          </div>

          <nav className="hidden items-center gap-4 text-sm font-medium md:flex">
            <Link
              className="flex min-h-11 items-center text-muted-foreground hover:text-foreground"
              href={`/${locale}/catalogue`}
            >
              {dict.nav.catalogue}
            </Link>
            <Link
              className="flex min-h-11 items-center text-muted-foreground hover:text-foreground"
              href={`/${locale}/blog`}
            >
              Blog
            </Link>
            <Link
              className="flex min-h-11 items-center text-muted-foreground hover:text-foreground"
              href={`/${locale}/studio`}
            >
              Studio
            </Link>
            <Link
              className="flex min-h-11 items-center text-muted-foreground hover:text-foreground"
              href={`/${locale}/suivi`}
            >
              {dict.nav.trackOrder}
            </Link>
            <Link
              className="flex min-h-11 items-center text-muted-foreground hover:text-foreground"
              href={`/${locale}/sav`}
            >
              {dict.nav.support}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
            <AudioPlayer label={dict.nav.musicToggle} locale={locale} />

            <Suspense fallback={null}>
              <LanguageSwitch locale={locale} />
            </Suspense>

            <Link
              aria-label={`${dict.nav.cart} (${cartCount})`}
              className="relative flex min-h-11 min-w-10 items-center justify-center rounded-sm px-1 hover:bg-accent sm:min-w-11"
              href={`/${locale}/panier`}
            >
              <HugeiconsIcon
                aria-hidden="true"
                className="size-5 shrink-0"
                icon={ShoppingCart01Icon}
                strokeWidth={2}
              />
              <Badge
                className="ml-0.5 min-w-5 justify-center px-1 tabular-nums sm:ml-1"
                variant="secondary"
              >
                {cartCount}
              </Badge>
            </Link>
          </div>
        </div>
        {/* Accès direct 1-tap Suivi & SAV sur mobile (bas d'écran libre pour l'achat) */}
        <nav
          aria-label={locale === "en" ? "Quick access" : "Accès rapide"}
          className="flex items-center justify-between border-t border-border bg-muted/40 px-2 text-xs font-medium md:hidden"
        >
          <Link
            className="flex min-h-11 flex-1 items-center justify-center px-1.5 whitespace-nowrap text-accent-ink underline-offset-4 hover:underline"
            href={`/${locale}/catalogue`}
          >
            {dict.nav.catalogue}
          </Link>
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-border" />
          <Link
            className="flex min-h-11 flex-1 items-center justify-center px-1.5 whitespace-nowrap text-accent-ink underline-offset-4 hover:underline"
            href={`/${locale}/suivi`}
          >
            {locale === "en" ? "Track" : "Suivi"}
          </Link>
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-border" />
          <Link
            className="flex min-h-11 flex-1 items-center justify-center px-1.5 whitespace-nowrap text-accent-ink underline-offset-4 hover:underline"
            href={`/${locale}/sav`}
          >
            {locale === "en" ? "Support" : "SAV"}
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>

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
    </div>
  )
}

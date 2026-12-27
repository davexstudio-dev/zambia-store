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
 * En-tête compact : logo, lecteur audio discret, sélecteur FR | EN, suivi, SAV et panier.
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
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    aria-label={dict.nav.menu}
                    className="min-h-11 min-w-11 md:hidden"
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
              className="flex min-h-11 items-center font-bold tracking-tight text-accent-ink whitespace-nowrap"
              href={`/${locale}`}
            >
              {dict.brand}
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

          <div className="flex items-center gap-1 sm:gap-2">
            <AudioPlayer label={dict.nav.musicToggle} locale={locale} />

            <Suspense fallback={null}>
              <LanguageSwitch locale={locale} />
            </Suspense>

            <Link
              aria-label={`${dict.nav.cart} (${cartCount})`}
              className="relative flex min-h-11 min-w-11 items-center justify-center rounded-sm hover:bg-accent"
              href={`/${locale}/panier`}
            >
              <HugeiconsIcon aria-hidden="true" icon={ShoppingCart01Icon} strokeWidth={2} />
              <Badge className="ml-1 min-w-5 justify-center px-1 tabular-nums" variant="secondary">
                {cartCount}
              </Badge>
            </Link>
          </div>
        </div>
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

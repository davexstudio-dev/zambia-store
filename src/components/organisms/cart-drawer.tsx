"use client"

import Link from "next/link"
import { useEffect } from "react"

import { buttonVariants } from "@/components/atoms/button"
import { Modal } from "@/components/molecules/modal"
import { CartLines, CartTotal, useCart } from "@/components/organisms/cart-lines"
import { ConsentPrompt } from "@/components/organisms/consent"
import { useConsent } from "@/lib/consent"
import type { Locale } from "@/lib/i18n/config"
import { useCartStore } from "@/stores/cart-store"

const COPY = {
  fr: {
    title: "Votre panier",
    empty: "Votre panier est vide.",
    item: "article",
    items: "articles",
    order: "Commander",
    shop: "Voir le catalogue",
    note: "Aucun paiement n'est débité en ligne ; la validation est manuelle.",
  },
  en: {
    title: "Your cart",
    empty: "Your cart is empty.",
    item: "item",
    items: "items",
    order: "Checkout",
    shop: "See the catalogue",
    note: "No online payment is charged; validation is manual.",
  },
} satisfies Record<Locale, unknown>

/**
 * Tiroir du panier, ouvert par l'en-tête et après un ajout. « Commander » mène au formulaire de
 * la page Panier, qui reste accessible sans le tiroir.
 */
export function CartDrawer({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  const { items, count } = useCart()
  const open = useCartStore((state) => state.drawerOpen)
  const setOpen = useCartStore((state) => state.setDrawerOpen)
  const locked = useConsent() !== "granted"
  const empty = locked || items.length === 0

  // Le tiroir vit dans le gabarit : sans cela, il resterait ouvert après un retour arrière.
  useEffect(() => {
    const close = () => setOpen(false)
    window.addEventListener("popstate", close)
    return () => {
      window.removeEventListener("popstate", close)
      close()
    }
  }, [setOpen])

  return (
    <Modal
      description={empty ? t.empty : `${count} ${count > 1 ? t.items : t.item}`}
      footer={
        empty ? undefined : (
          <div className="flex flex-col gap-3">
            <CartTotal locale={locale} />
            <Link
              className={buttonVariants({ size: "touch", className: "w-full" })}
              href={`/${locale}/panier#commande`}
              onClick={() => setOpen(false)}
            >
              {t.order}
            </Link>
            <p className="text-xs text-muted-foreground">{t.note}</p>
          </div>
        )
      }
      locale={locale}
      onOpenChange={setOpen}
      open={open}
      side="right"
      title={t.title}
    >
      {locked ? (
        <ConsentPrompt locale={locale} />
      ) : empty ? (
        <Link
          className={buttonVariants({ size: "touch-sm", variant: "outline" })}
          href={`/${locale}/catalogue`}
          onClick={() => setOpen(false)}
        >
          {t.shop}
        </Link>
      ) : (
        <CartLines locale={locale} />
      )}
    </Modal>
  )
}

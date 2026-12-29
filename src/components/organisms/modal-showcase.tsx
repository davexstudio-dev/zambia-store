"use client"

import { Button } from "@/components/atoms/button"
import { BrandLogo } from "@/components/molecules/brand"
import { Modal } from "@/components/molecules/modal"
import { CartDrawer } from "@/components/organisms/cart-drawer"
import { useCartStore } from "@/stores/cart-store"

const SIDES = [
  { side: "center", label: "Fenêtre centrée" },
  { side: "left", label: "Tiroir à gauche" },
  { side: "bottom", label: "Tiroir en bas" },
] as const

/** Logo, modal commun et tiroir du panier, pour /design-system. */
export function ModalShowcase() {
  const openCart = useCartStore((state) => state.setDrawerOpen)
  return (
    <div className="flex w-full flex-wrap items-center gap-4">
      <BrandLogo />
      {SIDES.map(({ side, label }) => (
        <Modal
          description="Le contenu défile sous l'en-tête."
          key={side}
          side={side}
          title={label}
          trigger={
            <Button size="touch-sm" variant="outline">
              {label}
            </Button>
          }
        >
          <p className="text-base">Échap, la croix ou un clic à côté ferment le modal.</p>
        </Modal>
      ))}
      <Button onClick={() => openCart(true)} size="touch-sm" variant="outline">
        Ouvrir le panier
      </Button>
      <CartDrawer locale="fr" />
    </div>
  )
}

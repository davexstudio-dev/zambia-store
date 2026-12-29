"use client"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import type { Locale } from "@/lib/i18n/config"
import { useHydrated } from "@/lib/use-hydrated"
import { useCartStore } from "@/stores/cart-store"

const COPY = {
  fr: {
    decrease: "Diminuer",
    increase: "Augmenter",
    quantity: "Quantité",
    remove: "Supprimer",
    total: "Total estimé",
  },
  en: {
    decrease: "Decrease",
    increase: "Increase",
    quantity: "Quantity",
    remove: "Remove",
    total: "Estimated total",
  },
} satisfies Record<Locale, unknown>

/** Contenu du panier, vide jusqu'à la lecture du stockage local. */
export function useCart() {
  const hydrated = useHydrated()
  const stored = useCartStore((state) => state.items)
  const items = hydrated ? stored : []
  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    totalFcfa: items.reduce((sum, item) => sum + item.unitPriceFcfa * item.quantity, 0),
  }
}

/** Lignes du panier, partagées par la page Panier et le tiroir. */
export function CartLines({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  const { items } = useCart()
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const removeItem = useCartStore((state) => state.removeItem)

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li className="flex flex-col gap-2 rounded-sm border border-border p-3" key={item.id}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium">{item.productName}</p>
              <p className="text-xs text-muted-foreground">
                {item.colorLabel} · {item.size} · {item.materialLabel} · {item.styleLabel}
              </p>
            </div>
            <PriceFcfa amount={item.unitPriceFcfa * item.quantity} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Button
                aria-label={`${t.decrease} ${item.productName}`}
                className="min-h-11 min-w-11 text-lg font-bold"
                onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                size="sm"
                type="button"
                variant="outline"
              >
                −
              </Button>
              <Input
                aria-label={`${t.quantity} ${item.productName}`}
                className="min-h-11 w-16 text-center text-base tabular-nums"
                max={50}
                min={1}
                onChange={(e) =>
                  updateQuantity(
                    item.id,
                    Math.min(50, Math.max(1, Number.parseInt(e.target.value, 10) || 1)),
                  )
                }
                type="number"
                value={item.quantity}
              />
              <Button
                aria-label={`${t.increase} ${item.productName}`}
                className="min-h-11 min-w-11 text-lg font-bold"
                onClick={() => updateQuantity(item.id, Math.min(50, item.quantity + 1))}
                size="sm"
                type="button"
                variant="outline"
              >
                +
              </Button>
            </div>
            <Button
              aria-label={`${t.remove} ${item.productName}, ${item.size}`}
              className="min-h-11"
              onClick={() => removeItem(item.id)}
              size="sm"
              type="button"
              variant="outline"
            >
              {t.remove}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function CartTotal({ locale }: { locale: Locale }) {
  const { totalFcfa } = useCart()
  return (
    <p className="flex items-center justify-between">
      <span className="text-sm font-medium">{COPY[locale].total}</span>
      <span className="text-xl font-bold">
        <PriceFcfa amount={totalFcfa} />
      </span>
    </p>
  )
}

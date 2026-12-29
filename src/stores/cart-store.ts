"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import { consentStorage } from "@/lib/consent"

export type CartItem = {
  id: string
  productId: string
  productName: string
  /** Null when the catalogue has no validated colour. */
  colorId: string | null
  colorLabel: string
  materialId: string
  materialLabel: string
  styleId: string
  styleLabel: string
  size: string
  quantity: number
  unitPriceFcfa: number
}

type CartState = {
  items: CartItem[]
  /** Tiroir du panier ; état d'affichage, jamais enregistré. */
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
  addItems: (items: readonly Omit<CartItem, "id">[]) => void
  updateQuantity: (id: string, quantity: number) => void
  removeItem: (id: string) => void
  clear: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      drawerOpen: false,
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
      addItems: (newItems) =>
        set((state) => {
          const next = [...state.items]
          for (const item of newItems) {
            const key = `${item.productId}:${item.colorId ?? "standard"}:${item.materialId}:${item.styleId}:${item.size}`
            const existing = next.find((entry) => entry.id === key)
            if (existing) {
              existing.quantity += item.quantity
            } else {
              next.push({ ...item, id: key })
            }
          }
          return { items: next }
        }),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item,
          ),
        })),
      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "zambia-cart",
      storage: createJSONStorage(() => consentStorage),
      // Version 0 lines carry no colour identifier and can no longer be ordered.
      version: 1,
      partialize: ({ items }) => ({ items }),
      migrate: () => ({ items: [] }),
    },
  ),
)

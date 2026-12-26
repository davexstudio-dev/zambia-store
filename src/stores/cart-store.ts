"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

export type CartItem = {
  id: string
  productId: string
  productName: string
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
  addItems: (items: readonly Omit<CartItem, "id">[]) => void
  updateQuantity: (id: string, quantity: number) => void
  removeItem: (id: string) => void
  clear: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItems: (newItems) =>
        set((state) => {
          const next = [...state.items]
          for (const item of newItems) {
            const key = `${item.productId}:${item.colorLabel}:${item.materialId}:${item.styleId}:${item.size}`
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
    },
  ),
)

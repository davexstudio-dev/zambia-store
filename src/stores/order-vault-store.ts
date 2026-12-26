"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

export type VaultEntry = {
  orderNumber: string
  trackingCode: string
  savedAt: string
}

type OrderVaultState = {
  entries: VaultEntry[]
  saveOrder: (entry: Omit<VaultEntry, "savedAt">) => void
  clearAll: () => void
}

/**
 * Coffre local : mémorise numéro de commande, code de suivi et date sur l'appareil
 * (localStorage) pour retrouver la commande après retour de Wave ou Orange Money.
 */
export const useOrderVaultStore = create<OrderVaultState>()(
  persist(
    (set) => ({
      entries: [],
      saveOrder: (entry) =>
        set((state) => {
          const filtered = state.entries.filter((e) => e.orderNumber !== entry.orderNumber)
          return {
            entries: [{ ...entry, savedAt: new Date().toISOString() }, ...filtered],
          }
        }),
      clearAll: () => set({ entries: [] }),
    }),
    {
      name: "zambia-order-vault",
    },
  ),
)

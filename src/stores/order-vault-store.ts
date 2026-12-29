"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import { consentStorage } from "@/lib/consent"
import type { PublicOrder } from "@/modules/orders/domain"

export type VaultEntry = {
  orderNumber: string
  trackingCode: string
  savedAt: string
  /** Last state seen online, readable offline. No name, phone, address or proof. */
  snapshot?: { status: PublicOrder["status"]; totalFcfa: number; seenAt: string }
}

type OrderVaultState = {
  entries: VaultEntry[]
  saveOrder: (entry: Omit<VaultEntry, "savedAt">) => void
  rememberState: (order: Pick<PublicOrder, "orderNumber" | "status" | "totalFcfa">) => void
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
      rememberState: ({ orderNumber, status, totalFcfa }) =>
        set((state) => ({
          entries: state.entries.map((entry) =>
            entry.orderNumber === orderNumber
              ? { ...entry, snapshot: { status, totalFcfa, seenAt: new Date().toISOString() } }
              : entry,
          ),
        })),
      clearAll: () => set({ entries: [] }),
    }),
    {
      name: "zambia-order-vault",
      storage: createJSONStorage(() => consentStorage),
    },
  ),
)

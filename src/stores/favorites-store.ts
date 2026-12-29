"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import { consentStorage } from "@/lib/consent"

import type { ProceduralDesign } from "@/modules/studio/domain"

type FavoritesState = {
  designs: ProceduralDesign[]
  toggle: (design: ProceduralDesign) => void
}

/** Favourite designs, kept on this device. */
export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set) => ({
      designs: [],
      toggle: (design) =>
        set((state) => ({
          designs: state.designs.some((entry) => entry.id === design.id)
            ? state.designs.filter((entry) => entry.id !== design.id)
            : [...state.designs, design],
        })),
    }),
    { name: "zambia-favorites", storage: createJSONStorage(() => consentStorage) },
  ),
)

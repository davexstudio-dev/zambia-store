"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

type AudioState = {
  muted: boolean
  volume: number
  toggleMuted: () => void
  setVolume: (volume: number) => void
}

/** Préférence du lecteur audio : muet par défaut, persistée sur l'appareil. */
export const useAudioStore = create<AudioState>()(
  persist(
    (set) => ({
      muted: true,
      volume: 0.25,
      toggleMuted: () => set((state) => ({ muted: !state.muted })),
      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),
    }),
    {
      name: "zambia-audio-prefs",
    },
  ),
)

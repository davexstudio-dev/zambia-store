"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import type { AudioTrack } from "@/lib/audio-tracks"
import { consentStorage } from "@/lib/consent"

type AudioState = {
  volume: number
  trackId: AudioTrack["id"]
  setVolume: (volume: number) => void
  setTrack: (trackId: AudioTrack["id"]) => void
}

/**
 * Music preferences kept on the device. Playing is deliberately not persisted: the music
 * never starts by itself.
 */
export const useAudioStore = create<AudioState>()(
  persist(
    (set) => ({
      volume: 0.25,
      trackId: "lagune",
      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),
      setTrack: (trackId) => set({ trackId }),
    }),
    { name: "zambia-audio-prefs", storage: createJSONStorage(() => consentStorage) },
  ),
)

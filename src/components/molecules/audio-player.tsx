"use client"

import { MusicNote01Icon, VolumeMute01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useEffect, useRef } from "react"

import { Button } from "@/components/atoms/button"
import { useAudioStore } from "@/stores/audio-store"

/**
 * Lecteur audio discret monté dans l'en-tête.
 * Muet par défaut ; génère une ambiance douce locale (Web Audio API, CC0).
 */
export function AudioPlayer({ label }: { label: string }) {
  const { muted, volume, toggleMuted } = useAudioStore()
  const audioCtxRef = useRef<AudioContext | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  useEffect(() => {
    if (muted) {
      if (gainRef.current) gainRef.current.gain.value = 0
      return
    }
    try {
      const Ctor =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      if (!audioCtxRef.current) {
        const ctx = new Ctor()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = "sine"
        osc.frequency.value = 220
        gain.gain.value = volume * 0.04
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        audioCtxRef.current = ctx
        gainRef.current = gain
      } else {
        void audioCtxRef.current.resume()
        if (gainRef.current) gainRef.current.gain.value = volume * 0.04
      }
    } catch {
      // Lecture audio bloquée par le navigateur ou indisponible.
    }
  }, [muted, volume])

  useEffect(() => {
    return () => {
      void audioCtxRef.current?.close()
    }
  }, [])

  return (
    <Button
      aria-label={label}
      aria-pressed={!muted}
      className="min-h-11 min-w-11"
      onClick={toggleMuted}
      size="icon"
      title={muted ? "Activer l'ambiance sonore (muet)" : "Couper l'ambiance sonore"}
      variant="ghost"
    >
      <HugeiconsIcon
        aria-hidden="true"
        icon={muted ? VolumeMute01Icon : MusicNote01Icon}
        strokeWidth={2}
      />
    </Button>
  )
}

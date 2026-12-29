"use client"

import { useSyncExternalStore } from "react"
import type { StateStorage } from "zustand/middleware"

/**
 * Visitor consent (ADR 0006). Until it is granted, nothing about the visitor is kept on the
 * device: no cart, tracking code, favourite, preference or offline copy. Only the answer is.
 */
export const CONSENT_KEY = "zambia-consent"
export type Consent = "granted" | "refused"

const listeners = new Set<() => void>()

function parse(value: string | null | undefined): Consent | null {
  return value === "granted" || value === "refused" ? value : null
}

/** localStorage first; the cookie survives a browser that empties or blocks it. */
export function readConsent(): Consent | null {
  if (typeof window === "undefined") return null
  try {
    const stored = parse(window.localStorage.getItem(CONSENT_KEY))
    if (stored) return stored
  } catch {
    // Storage blocked: fall back to the cookie.
  }
  const cookie = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_KEY}=([^;]*)`))
  return parse(cookie?.[1])
}

export function setConsent(value: Consent): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, value)
  } catch {
    // Storage blocked: the cookie alone remembers the answer.
  }
  const secure = window.location.protocol === "https:" ? "; secure" : ""
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing from some supported browsers
  document.cookie = `${CONSENT_KEY}=${value}; path=/; max-age=31536000; samesite=lax${secure}`
  for (const listener of listeners) listener()
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

/** `undefined` during server rendering and hydration, then the answer (`null` if none yet). */
export function useConsent(): Consent | null | undefined {
  return useSyncExternalStore<Consent | null | undefined>(
    subscribeConsent,
    readConsent,
    () => undefined,
  )
}

/**
 * Storage of the persisted stores and of the query cache: reads freely, writes only once consent
 * is granted. A browser that blocks or fills localStorage keeps nothing, without an error.
 */
export const consentStorage = {
  getItem: (name: string) => {
    try {
      return window.localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name: string, value: string) => {
    if (readConsent() !== "granted") return
    try {
      window.localStorage.setItem(name, value)
    } catch {
      // Blocked or full: the data lives for this visit only.
    }
  },
  removeItem: (name: string) => {
    try {
      window.localStorage.removeItem(name)
    } catch {
      // Blocked: nothing was stored.
    }
  },
} satisfies StateStorage

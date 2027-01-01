import { readConsent } from "@/lib/consent"

/** Production only: a worker caching the development bundles would serve stale code. */
export function registerServiceWorker(): void {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return
  navigator.serviceWorker
    .register("/sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then((registration) => {
      // Consent may have been withdrawn while the worker was starting.
      if (readConsent() !== "granted") return
      // What this first visit loaded before the worker existed, so a reload works offline.
      const loaded = performance.getEntriesByType("resource").map((entry) => entry.name)
      registration.active?.postMessage({ type: "cache", urls: [window.location.href, ...loaded] })
    })
    .catch(() => {
      // Offline support is a bonus: the shop works without it.
    })
}

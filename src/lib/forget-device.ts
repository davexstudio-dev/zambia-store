import { LOCALE_COOKIE } from "@/components/molecules/language-switch"
import { useAudioStore } from "@/stores/audio-store"
import { useCartStore } from "@/stores/cart-store"
import { useFavoritesStore } from "@/stores/favorites-store"
import { useOrderVaultStore } from "@/stores/order-vault-store"

export const QUERY_CACHE_KEY = "zambia-query-cache"
const CACHE_PREFIX = "zambia-"

async function removeOfflineCopy(): Promise<void> {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map((registration) => registration.unregister()))
  }
  if ("caches" in window) {
    const names = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX))
    await Promise.all(names.map((name) => caches.delete(name)))
  }
}

/**
 * Withdrawn consent (ADR 0006): removes what the site kept on this device, in memory too.
 * Only the answer to the consent question stays.
 */
export async function forgetDevice(): Promise<void> {
  // Writing is already refused, so these resets stay in memory.
  useCartStore.setState(useCartStore.getInitialState(), true)
  useFavoritesStore.setState(useFavoritesStore.getInitialState(), true)
  useOrderVaultStore.setState(useOrderVaultStore.getInitialState(), true)
  useAudioStore.setState(useAudioStore.getInitialState(), true)
  useCartStore.persist.clearStorage()
  useFavoritesStore.persist.clearStorage()
  useOrderVaultStore.persist.clearStorage()
  useAudioStore.persist.clearStorage()
  try {
    window.localStorage.removeItem(QUERY_CACHE_KEY)
  } catch {
    // Storage blocked: nothing could be kept there.
  }
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing from some supported browsers
  document.cookie = `${LOCALE_COOKIE}=; path=/; max-age=0`
  // A browser that blocks these APIs has no offline copy to remove.
  await removeOfflineCopy().catch(() => {})
}

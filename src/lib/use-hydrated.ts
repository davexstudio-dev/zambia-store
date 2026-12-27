import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/**
 * False during server rendering and hydration. Stores persisted in localStorage must not be
 * read before it turns true, or the server markup and the first client render differ.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

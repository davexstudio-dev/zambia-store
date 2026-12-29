"use client"

import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister"
import { onlineManager, type QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { persistQueryClient } from "@tanstack/react-query-persist-client"
import { useEffect, useState } from "react"

import { consentStorage, useConsent } from "@/lib/consent"
import { forgetDevice, QUERY_CACHE_KEY } from "@/lib/forget-device"
import { useNetworkStore } from "@/lib/network-status"
import { readErrorCode } from "@/lib/orpc-errors"
import { isPersistable, makeQueryClient, OFFLINE_MAX_AGE } from "@/lib/query/client"
import { rpc } from "@/lib/rpc-client"
import { registerServiceWorker } from "@/lib/service-worker"

const RETRY_DELAY = 10_000

/** An oRPC error carries a code: its absence means the server was never reached. */
function watchNetwork(client: QueryClient): () => void {
  const report = (status: string | undefined, error: unknown) => {
    if (status === "success") useNetworkStore.getState().set({ lost: false })
    if (status === "error" && !readErrorCode(error)) useNetworkStore.getState().set({ lost: true })
  }
  const unsubscribe = [
    client.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type !== "setState") {
        report(event.query.state.status, event.query.state.error)
      }
    }),
    client.getMutationCache().subscribe((event) => {
      if (event.type === "updated") {
        report(event.mutation.state.status, event.mutation.state.error)
      }
    }),
  ]
  return () => {
    for (const stop of unsubscribe) stop()
  }
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(makeQueryClient)
  const consent = useConsent()
  const consented = consent === "granted"
  const lost = useNetworkStore((state) => state.lost)
  const online = useNetworkStore((state) => state.online)

  useEffect(() => {
    const update = () => {
      const online = navigator.onLine
      useNetworkStore.getState().set(online ? { online } : { online, lost: false })
      // Back online: paused queries resume and stale ones are fetched again.
      onlineManager.setOnline(online)
    }
    update()
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    const stopWatching = watchNetwork(client)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
      stopWatching()
    }
  }, [client])

  // The browser cannot tell that the server came back: ask until it answers.
  useEffect(() => {
    if (!lost || !online) return
    const timer = window.setInterval(() => {
      rpc.health
        .check()
        .then(() => {
          useNetworkStore.getState().set({ lost: false })
          void client.invalidateQueries()
        })
        .catch(() => {})
    }, RETRY_DELAY)
    return () => window.clearInterval(timer)
  }, [client, lost, online])

  useEffect(() => {
    if (!consented) return
    const [unsubscribe] = persistQueryClient({
      queryClient: client,
      persister: createAsyncStoragePersister({
        // Gated: a write delayed past a withdrawal of consent is dropped.
        storage: consentStorage,
        key: QUERY_CACHE_KEY,
      }),
      maxAge: OFFLINE_MAX_AGE,
      dehydrateOptions: {
        shouldDehydrateQuery: (query) =>
          query.state.status === "success" && isPersistable(query.queryKey),
        shouldDehydrateMutation: () => false,
      },
    })
    registerServiceWorker()
    return unsubscribe
  }, [client, consented])

  // Declared after the persistence effect, so that it has stopped before anything is erased.
  // The answer also arrives from another tab, through the `storage` event.
  useEffect(() => {
    if (consent === "refused") void forgetDevice()
  }, [consent])

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

import { create } from "zustand"

type NetworkState = {
  /** `navigator.onLine` as the browser last reported it. */
  online: boolean
  /** The browser says it is online, yet a request did not reach the server. */
  lost: boolean
  set: (state: Partial<Pick<NetworkState, "online" | "lost">>) => void
}

/** Never persisted: it describes this very moment. */
export const useNetworkStore = create<NetworkState>()((set) => ({
  online: true,
  lost: false,
  set,
}))

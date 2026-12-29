import { createORPCClient } from "@orpc/client"
import { RPCLink } from "@orpc/client/fetch"
import type { ContractRouterClient } from "@orpc/contract"

import type { Contract } from "@/server/contract"

/** Typed client of the oRPC contract (ADR 0001). Browser only. */
const link = new RPCLink({
  url: () => `${window.location.origin}/rpc`,
  // Resolved at each call, not captured at import.
  fetch: (request, init) => globalThis.fetch(request, init),
})

export const rpc: ContractRouterClient<Contract> = createORPCClient(link)

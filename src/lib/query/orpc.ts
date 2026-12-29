import { createTanstackQueryUtils } from "@orpc/tanstack-query"

import { rpc } from "@/lib/rpc-client"

/**
 * Single source of the query and mutation keys (ADR 0007): every key is derived from the
 * contract path and its input, e.g. `orpc.catalog.listDetails.queryKey({ input })`.
 */
export const orpc = createTanstackQueryUtils(rpc)

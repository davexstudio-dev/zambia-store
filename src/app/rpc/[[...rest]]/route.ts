import { onError } from "@orpc/server"
import { BodyLimitPlugin, RPCHandler } from "@orpc/server/fetch"
import { ResponseHeadersPlugin } from "@orpc/server/plugins"
import { after } from "next/server"

import { createDatabaseHealthProbe } from "@/modules/health/server"
import { createSupabaseAuthPort } from "@/server/auth/supabase"
import { createServerContext } from "@/server/context"
import { localeFrom } from "@/server/http"
import { logError } from "@/server/log"
import { forbiddenRpcResponse, isSameOrigin } from "@/server/origin"
import { router } from "@/server/router"
import { db, mail, proofStorage, rateLimiters, scheduleJobs } from "@/server/runtime"

const handler = new RPCHandler(router, {
  // The largest legitimate input is a product sheet; proofs go straight to storage.
  plugins: [new ResponseHeadersPlugin(), new BodyLimitPlugin({ maxBodySize: 256 * 1024 })],
  interceptors: [onError((error) => logError("rpc", error))],
})

const auth = createSupabaseAuthPort()
const healthProbe = createDatabaseHealthProbe(db)

async function handle(request: Request) {
  // Every mutation goes through a non-safe method: refuse it when another site sent it.
  if (request.method !== "GET" && !isSameOrigin(request)) {
    return forbiddenRpcResponse(localeFrom(request.headers))
  }
  const { response } = await handler.handle(request, {
    prefix: "/rpc",
    context: createServerContext(request.headers, {
      rateLimiters,
      auth,
      mail,
      proofStorage,
      db,
      healthProbe,
      scheduleJobs,
      defer: after,
    }),
  })
  return response ?? new Response("Not found", { status: 404 })
}

export const GET = handle
export const POST = handle
export const PUT = handle
export const PATCH = handle
export const DELETE = handle

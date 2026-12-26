import { onError } from "@orpc/server"
import { RPCHandler } from "@orpc/server/fetch"
import { ResponseHeadersPlugin } from "@orpc/server/plugins"

import { getDb } from "@/db"
import { createDatabaseHealthProbe } from "@/modules/health/server"
import { createSupabaseAuthPort } from "@/server/auth/supabase"
import { createServerContext } from "@/server/context"
import { getMemoryMailPort } from "@/server/mail/memory"
import { resolveMailPort } from "@/server/mail/resend"
import { createRateLimiters } from "@/server/rate-limit"
import { router } from "@/server/router"

const handler = new RPCHandler(router, {
  plugins: [new ResponseHeadersPlugin()],
  interceptors: [
    onError((error) => {
      console.error("[rpc]", error)
    }),
  ],
})

const db = getDb()
const rateLimiters = createRateLimiters({ db })
const auth = createSupabaseAuthPort()
const mail = resolveMailPort(process.env, getMemoryMailPort())
const healthProbe = createDatabaseHealthProbe(db)

async function handle(request: Request) {
  const { response } = await handler.handle(request, {
    prefix: "/rpc",
    context: createServerContext(request.headers, { rateLimiters, auth, mail, db, healthProbe }),
  })
  return response ?? new Response("Not found", { status: 404 })
}

export const GET = handle
export const POST = handle
export const PUT = handle
export const PATCH = handle
export const DELETE = handle

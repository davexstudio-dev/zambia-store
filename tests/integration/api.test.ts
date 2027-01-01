import { call, implement } from "@orpc/server"
import { RPCHandler } from "@orpc/server/fetch"
import { ResponseHeadersPlugin } from "@orpc/server/plugins"
import { describe, expect, it } from "vitest"
import { z } from "zod"

import { readBadRequestFieldMap } from "@/lib/orpc-errors"
import { type Context, createMemoryContext } from "@/server/context"
import { base, baseErrors } from "@/server/contract/base"
import { router } from "@/server/router"

describe("API oRPC", () => {
  it("health.check répond selon le contrat avec horloge injectée", async () => {
    const fixed = Date.parse("2026-12-26T15:00:00.000Z")
    const result = await call(router.health.check, undefined, {
      context: createMemoryContext({
        now: () => fixed,
        healthProbe: async () => "ok",
      }),
    })
    expect(result).toEqual({
      status: "ok",
      database: "ok",
      time: "2026-12-26T15:00:00.000Z",
    })
  })

  it("health.check renvoie degraded quand la base échoue", async () => {
    const result = await call(router.health.check, undefined, {
      context: createMemoryContext({
        healthProbe: async () => "error",
      }),
    })
    expect(result.status).toBe("degraded")
    expect(result.database).toBe("error")
  })

  it("expose NOT_FOUND, UNAUTHORIZED, RATE_LIMITED, CONFLICT et INTERNAL", () => {
    expect(baseErrors.NOT_FOUND.status).toBe(404)
    expect(baseErrors.UNAUTHORIZED.status).toBe(401)
    expect(baseErrors.FORBIDDEN.status).toBe(403)
    expect(baseErrors.RATE_LIMITED.status).toBe(429)
    expect(baseErrors.CONFLICT.status).toBe(409)
    expect(baseErrors.INTERNAL.status).toBe(500)
  })

  it("renvoie RATE_LIMITED après 30 requêtes puis récupère après 60s", async () => {
    let t = 0
    const ctx = createMemoryContext({ now: () => t })
    for (let i = 0; i < 30; i += 1) {
      await call(router.health.check, undefined, { context: ctx })
    }
    await expect(call(router.health.check, undefined, { context: ctx })).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
      data: { retryAfterSeconds: 60 },
    })

    t += 60_000
    expect((await call(router.health.check, undefined, { context: ctx })).status).toBe("ok")
  })

  it("renvoie BAD_REQUEST natif (400) lisible par readBadRequestFieldMap", async () => {
    const probeContract = {
      echo: base.input(
        z.object({
          name: z.string().min(2),
          email: z.email(),
        }),
      ),
    }
    const probeOs = implement(probeContract).$context<Context>()
    const probeRouter = probeOs.router({
      echo: probeOs.echo.handler(({ input }) => input),
    })

    const handler = new RPCHandler(probeRouter, {
      plugins: [new ResponseHeadersPlugin()],
    })
    const request = new Request("http://localhost/rpc/echo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { name: "a", email: "invalide" } }),
    })

    const { response } = await handler.handle(request, {
      prefix: "/rpc",
      context: createMemoryContext(),
    })

    expect(response?.status).toBe(400)
    const body = (await response?.json()) as { json?: unknown }
    const fieldMap = readBadRequestFieldMap(body.json)
    expect(fieldMap.name).toBeTruthy()
    expect(fieldMap.email).toBeTruthy()
  })
})

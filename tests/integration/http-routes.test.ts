import { call } from "@orpc/server"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { contract } from "@/server/contract"
import { createRateLimiters, type RateLimiters } from "@/server/rate-limit"
import { router } from "@/server/router"
import { setupWorld, type World } from "./helpers"

/** The production wiring, replaced by a PGlite world and fresh limiters for each test. */
const wiring = vi.hoisted(() => ({
  db: null as unknown,
  rateLimiters: {} as Record<string, unknown>,
  runJobsNow: async (): Promise<unknown> => null,
}))

vi.mock("@/server/runtime", () => ({
  get db() {
    return wiring.db
  },
  get rateLimiters() {
    return wiring.rateLimiters as unknown as RateLimiters
  },
  runJobsNow: () => wiring.runJobsNow(),
  mail: {},
  proofStorage: {},
  scheduleJobs: () => {},
}))
vi.mock("@/server/auth/supabase", () => ({
  createSupabaseAuthPort: () => ({
    getSession: async () => null,
    signIn: async () => ({ ok: false }),
    signOut: async () => {},
    sendPasswordReset: async () => {},
    getRecoveryUser: async () => null,
    updatePassword: async () => ({ ok: false, reason: "invalid_link" }),
  }),
}))

const SITE = "http://shop.example"
let world: World

beforeAll(async () => {
  world = await setupWorld()
}, 60_000)
afterAll(async () => {
  await world.client.close()
})
beforeEach(() => {
  wiring.db = world.db
  wiring.rateLimiters = createRateLimiters({ now: () => world.clock.now })
  wiring.runJobsNow = async () => null
  vi.stubEnv("SITE_URL", SITE)
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

const jsonRequest = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${SITE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: SITE, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })

/** A body without Content-Length, sent in chunks. */
const chunkedRequest = (path: string, chunks: number) => {
  let sent = 0
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent === chunks) return controller.close()
      sent += 1
      controller.enqueue(new TextEncoder().encode(" ".repeat(8 * 1024)))
    },
  })
  return {
    request: new Request(`${SITE}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: SITE },
      body,
      duplex: "half",
    } as RequestInit),
    sent: () => sent,
  }
}

describe("POST /api/orders/receipt", () => {
  const post = async (request: Request) =>
    (await import("@/app/api/orders/receipt/route")).POST(request)
  const access = (order: { orderNumber: string; trackingCode: string }) => ({
    orderNumber: order.orderNumber,
    trackingCode: order.trackingCode,
  })

  it("rend le reçu en français puis en anglais, avec le nom de fichier attendu", async () => {
    const order = await world.placeOrder()
    for (const { locale, file } of [
      { locale: "fr", file: `recu-${order.orderNumber}.pdf` },
      { locale: "en", file: `receipt-${order.orderNumber}.pdf` },
    ]) {
      const response = await post(jsonRequest("/api/orders/receipt", { ...access(order), locale }))
      expect(response.status).toBe(200)
      expect(response.headers.get("content-type")).toBe("application/pdf")
      expect(response.headers.get("content-disposition")).toBe(`attachment; filename="${file}"`)
      expect(response.headers.get("cache-control")).toBe("no-store")
      expect((await response.text()).startsWith("%PDF-")).toBe(true)
    }
  })

  it("refuse une autre origine en 403", async () => {
    const response = await post(
      jsonRequest("/api/orders/receipt", {}, { origin: "https://evil.example" }),
    )
    expect(response.status).toBe(403)
  })

  it("répond un 503 neutre sans base", async () => {
    wiring.db = null
    const response = await post(jsonRequest("/api/orders/receipt", {}, { "accept-language": "en" }))
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error: "Service temporarily unavailable." })
  })

  it("cesse de lire un corps trop gros, sans Content-Length", async () => {
    const huge = chunkedRequest("/api/orders/receipt", 1000)
    expect((await post(huge.request)).status).toBe(400)
    expect(huge.sent()).toBeLessThan(10)
  })

  it("limite les essais par numéro de commande, quel que soit le client", async () => {
    const order = await world.placeOrder()
    const attempt = () =>
      post(
        jsonRequest("/api/orders/receipt", {
          orderNumber: order.orderNumber,
          trackingCode: "faux",
        }),
      )
    for (let i = 0; i < 20; i += 1) {
      // A new client limiter each time, as if the attacker changed address.
      wiring.rateLimiters.default = createRateLimiters().default
      expect((await attempt()).status).toBe(401)
    }
    wiring.rateLimiters.default = createRateLimiters().default
    expect((await attempt()).status).toBe(429)
  })
})

describe("GET /api/cron/jobs", () => {
  const get = async (authorization?: string) =>
    (await import("@/app/api/cron/jobs/route")).GET(
      new Request(`${SITE}/api/cron/jobs`, {
        headers: authorization ? { authorization } : {},
      }),
    )

  it("répond 401 sans le secret et 503 sans base", async () => {
    vi.stubEnv("CRON_SECRET", "cron-secret")
    expect((await get()).status).toBe(401)
    expect((await get("Bearer autre")).status).toBe(401)
    expect((await get("Bearer cron-secret")).status).toBe(503)
  })
})

describe("GET /api/health", () => {
  const get = async () =>
    (await import("@/app/api/health/route")).GET(new Request(`${SITE}/api/health`))

  it("délègue à health.check puis répond 429 quand la limite est atteinte", async () => {
    const first = await get()
    expect(await first.json()).toMatchObject({ time: expect.any(String) })
    for (let i = 0; i < 29; i += 1) await get()
    expect((await get()).status).toBe(429)
  })
})

describe("/rpc", () => {
  const rpc = async (request: Request) =>
    (await import("@/app/rpc/[[...rest]]/route")).POST(request)

  /** Every procedure of the contract, with its declared method. */
  function procedures(node: object, path: string[] = []): { path: string; method: string }[] {
    const def = (node as { "~orpc"?: { route?: { method?: string } } })["~orpc"]
    if (def) return [{ path: path.join("/"), method: def.route?.method ?? "POST" }]
    return Object.entries(node).flatMap(([key, child]) => procedures(child, [...path, key]))
  }
  const all = procedures(contract)

  it("ne déclare en GET que des lectures", () => {
    expect(
      all
        .filter((procedure) => procedure.method === "GET")
        .map((procedure) => procedure.path)
        .sort(),
    ).toMatchInlineSnapshot(`
      [
        "auth/session",
        "catalog/adminList",
        "catalog/getBySlug",
        "catalog/listDetails",
        "catalog/listPublic",
        "colors/adminList",
        "colors/listPublic",
        "dashboard/adminSummary",
        "emails/adminList",
        "emails/adminMode",
        "health/check",
        "jobs/adminList",
        "orders/adminList",
        "sav/adminList",
        "settings/adminGet",
        "settings/adminPaymentList",
        "social/adminList",
        "survey/adminSummary",
      ]
    `)
  })

  it("n'exécute aucune mutation demandée en GET", async () => {
    const mutations = all.filter((procedure) => procedure.method !== "GET")
    expect(mutations.length).toBeGreaterThan(10)
    for (const { path } of mutations) {
      wiring.rateLimiters = createRateLimiters()
      const response = await rpc(
        new Request(`${SITE}/rpc/${path}?data=${encodeURIComponent('{"json":{}}')}`),
      )
      expect(response.status, path).toBe(405)
    }
  })

  it("refuse une mutation d'un autre site dans la langue du visiteur", async () => {
    const response = await rpc(
      jsonRequest(
        "/rpc/auth/logout",
        { json: null },
        {
          origin: "https://evil.example",
          "accept-language": "en",
        },
      ),
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ json: { message: "Access denied." } })
  })

  it("refuse un corps démesuré", async () => {
    const huge = chunkedRequest("/rpc/auth/login", 1000)
    expect((await rpc(huge.request)).status).toBe(413)
  })
})

describe("limites complémentaires oRPC", () => {
  it("bloque la connexion au compte administrateur depuis des clients toujours neufs", async () => {
    const shared = createRateLimiters()
    const attempt = () =>
      call(
        router.auth.login,
        { email: "ADMIN@example.com", password: "faux" },
        {
          context: {
            ...world.publicCtx(),
            rateLimiters: { ...createRateLimiters(), target: shared.target },
          },
        },
      )
    for (let i = 0; i < 20; i += 1) {
      await expect(attempt()).rejects.toMatchObject({ code: "UNAUTHORIZED" })
    }
    await expect(attempt()).rejects.toMatchObject({ code: "RATE_LIMITED" })
  })

  it.each(["orders.lookup", "sav.lookup"] as const)(
    "limite %s par numéro de dossier",
    async (name) => {
      const shared = createRateLimiters()
      const context = () => ({
        ...world.publicCtx(),
        rateLimiters: { ...createRateLimiters(), target: shared.target },
      })
      const attempt = (number: string) =>
        name === "orders.lookup"
          ? call(
              router.orders.lookup,
              { orderNumber: number, trackingCode: "faux" },
              { context: context() },
            )
          : call(
              router.sav.lookup,
              { savNumber: number, trackingCode: "faux" },
              { context: context() },
            )
      for (let i = 0; i < 20; i += 1) {
        await expect(attempt("ZB-1")).rejects.toMatchObject({ code: "UNAUTHORIZED" })
      }
      await expect(attempt("zb-1")).rejects.toMatchObject({ code: "RATE_LIMITED" })
      await expect(attempt("ZB-2")).rejects.toMatchObject({ code: "UNAUTHORIZED" })
    },
  )
})

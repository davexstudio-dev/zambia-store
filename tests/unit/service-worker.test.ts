import { readFileSync } from "node:fs"
import { beforeEach, describe, expect, it } from "vitest"

const ORIGIN = "https://shop.example"

/** Runs public/sw.js against fake worker globals, and returns what a test needs to drive it. */
function loadWorker() {
  const stored = new Map<string, Map<string, unknown>>()
  const open = async (name: string) => {
    const entries = stored.get(name) ?? new Map<string, unknown>()
    stored.set(name, entries)
    return {
      put: async (key: unknown, value: unknown) => void entries.set(String(key), value),
      keys: async () => [...entries.keys()],
      delete: async (key: string) => entries.delete(key),
    }
  }
  const caches = {
    open,
    has: async (name: string) => stored.has(name),
    keys: async () => [...stored.keys()],
    delete: async (name: string) => stored.delete(name),
    match: async () => undefined,
  }
  const listeners = new Map<string, (event: unknown) => void>()
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, listener: (event: unknown) => void) =>
      listeners.set(type, listener),
    skipWaiting: () => {},
    clients: { claim: () => {} },
  }
  const fetch = async () => new Response("ok")
  new Function("self", "caches", "fetch", readFileSync("public/sw.js", "utf8"))(self, caches, fetch)

  async function emit(type: string, event: Record<string, unknown> = {}) {
    const work: Promise<unknown>[] = []
    let response: Promise<Response> | undefined
    listeners.get(type)?.({
      ...event,
      waitUntil: (promise: Promise<unknown>) => work.push(promise),
      respondWith: (promise: Promise<Response>) => {
        response = promise
      },
    })
    const answered = await response
    await Promise.all(work)
    return answered
  }
  return { emit, stored }
}

describe("service worker", () => {
  let worker: ReturnType<typeof loadWorker>
  beforeEach(() => {
    worker = loadWorker()
  })

  it("met en cache les adresses valides malgré une adresse illisible", async () => {
    await worker.emit("message", {
      data: { type: "cache", urls: ["pas une url", `${ORIGIN}/fr/catalogue`] },
    })
    expect([...(worker.stored.get("zambia-offline-v1")?.keys() ?? [])]).toEqual([
      `${ORIGIN}/fr/catalogue`,
    ])
  })

  it("ne recrée pas le cache effacé par un retrait du consentement", async () => {
    await worker.emit("install")
    worker.stored.delete("zambia-offline-v1")
    await worker.emit("fetch", {
      request: { method: "GET", mode: "navigate", url: `${ORIGIN}/fr/catalogue` },
    })
    expect(worker.stored.size).toBe(0)
  })

  it("propose le catalogue en français et en anglais sur la page hors ligne", async () => {
    const source = readFileSync("public/sw.js", "utf8")
    expect(source).toContain('href="/fr/catalogue"')
    expect(source).toMatch(
      /href="\/en\/catalogue"[^>]*lang="en"|lang="en"[^>]*href="\/en\/catalogue"/,
    )
  })
})

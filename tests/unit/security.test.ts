import { readFileSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"

import { isPersistable } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"
import { isAdminSession } from "@/server/auth/guard"
import { createMemoryAuthPort } from "@/server/auth/memory"
import { clientKeyFrom } from "@/server/context"
import { apiError, withApiErrors } from "@/server/http"
import { forbiddenRpcResponse, isSameOrigin } from "@/server/origin"

const ADMIN = "admin@example.test"

describe("garde /admin", () => {
  it("refuse l'absence de session (cookie factice ou expiré) et un compte non administrateur", async () => {
    const auth = createMemoryAuthPort()
    expect(await isAdminSession(auth, ADMIN)).toBe(false)
    auth.setSession({ id: "u1", email: "client@example.test" })
    expect(await isAdminSession(auth, ADMIN)).toBe(false)
    auth.setSession({ id: "u2", email: ADMIN })
    expect(await isAdminSession(auth, ADMIN)).toBe(true)
    expect(await isAdminSession(auth, undefined)).toBe(false)
  })
})

describe("origine des mutations", () => {
  const headers = (values: Record<string, string>) =>
    new Headers({ host: "shop.example", ...values })

  it("accepte la même origine et les appels hors navigateur", () => {
    expect(isSameOrigin(headers({ origin: "https://shop.example" }))).toBe(true)
    expect(isSameOrigin(headers({ "sec-fetch-site": "same-origin" }))).toBe(true)
    expect(isSameOrigin(headers({}))).toBe(true)
  })

  it("refuse une autre origine, un sous-domaine voisin et l'origine null", () => {
    expect(isSameOrigin(headers({ origin: "https://evil.example" }))).toBe(false)
    expect(isSameOrigin(headers({ origin: "null" }))).toBe(false)
    expect(isSameOrigin(headers({ "sec-fetch-site": "same-site" }))).toBe(false)
    expect(isSameOrigin(headers({ "sec-fetch-site": "cross-site" }))).toBe(false)
  })

  it("répond FORBIDDEN dans le format du client oRPC", async () => {
    const response = forbiddenRpcResponse()
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ json: { code: "FORBIDDEN" } })
  })
})

describe("adresse IP de confiance", () => {
  it("ignore x-forwarded-for sur Vercel, où le client peut le forger", () => {
    const forged = new Headers({ "x-forwarded-for": "192.0.2.1" })
    expect(clientKeyFrom(forged, true)).toBe("anonymous")
    expect(clientKeyFrom(forged, false)).toBe("192.0.2.1")
  })

  it("borne la longueur de la clé", () => {
    const long = new Headers({ "x-real-ip": "a".repeat(500) })
    expect(clientKeyFrom(long)).toHaveLength(64)
  })
})

describe("erreurs des routes /api", () => {
  it("traduit sans rien révéler de la configuration", async () => {
    const response = apiError("unavailable", "en")
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error: "Service temporarily unavailable." })
  })

  it("journalise une exception et répond un 500 neutre", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    const handler = withApiErrors("test", async () => {
      throw new Error("DATABASE_URL=postgres://secret")
    })
    const response = await handler(new Request("https://shop.example/api/x"))
    expect(response.status).toBe(500)
    expect(await response.text()).not.toContain("secret")
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })
})

describe("cache hors ligne", () => {
  it("ne persiste que le catalogue et les couleurs publiques", () => {
    const input = { locale: "fr" as const }
    expect(isPersistable(orpc.catalog.listDetails.queryKey({ input }))).toBe(true)
    expect(isPersistable(orpc.colors.listPublic.queryKey({ input }))).toBe(true)
    expect(isPersistable(orpc.orders.adminList.queryKey())).toBe(false)
    expect(isPersistable(orpc.sav.adminList.queryKey())).toBe(false)
    expect(isPersistable(orpc.catalog.adminList.queryKey())).toBe(false)
  })

  it("le service worker n'autorise que des pages publiques", () => {
    const source = readFileSync("public/sw.js", "utf8")
    const literal = source.match(/const PAGE = \/(.*)\/\n/)?.[1]
    const page = new RegExp(literal?.replace(/\r$/, "") ?? "(?!)")
    for (const path of ["/fr", "/en/catalogue", "/fr/produits/polo-uni", "/fr/suivi"]) {
      expect(page.test(path), path).toBe(true)
    }
    for (const path of ["/admin", "/admin/commandes", "/rpc/orders/lookup", "/api/health"]) {
      expect(page.test(path), path).toBe(false)
    }
    expect(page.test("/fr/sav")).toBe(false)
  })
})

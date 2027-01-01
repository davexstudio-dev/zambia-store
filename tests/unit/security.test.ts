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
  const request = (values: Record<string, string>, url = "https://shop.example/rpc/x") =>
    new Request(url, { method: "POST", headers: { host: "shop.example", ...values } })
  const site = { SITE_URL: "https://shop.example" }

  it("accepte l'origine canonique et le même site annoncé sans Origin", () => {
    expect(isSameOrigin(request({ origin: "https://shop.example" }), site)).toBe(true)
    expect(isSameOrigin(request({ "sec-fetch-site": "same-origin" }), site)).toBe(true)
  })

  it("compare schéma, hôte et port", () => {
    for (const origin of [
      "http://shop.example",
      "https://shop.example:8443",
      "https://evil.example",
      "null",
    ]) {
      expect(isSameOrigin(request({ origin }), site), origin).toBe(false)
    }
  })

  it("refuse une mutation sans Origin ni Sec-Fetch-Site same-origin", () => {
    expect(isSameOrigin(request({}), site)).toBe(false)
    expect(isSameOrigin(request({ "sec-fetch-site": "none" }), site)).toBe(false)
    expect(isSameOrigin(request({ "sec-fetch-site": "same-site" }), site)).toBe(false)
    expect(
      isSameOrigin(
        request({ origin: "https://shop.example", "sec-fetch-site": "cross-site" }),
        site,
      ),
    ).toBe(false)
  })

  it("accepte aussi les adresses du déploiement Vercel", () => {
    const env = { ...site, VERCEL_URL: "shop-abc.vercel.app" }
    expect(isSameOrigin(request({ origin: "https://shop-abc.vercel.app" }), env)).toBe(true)
  })

  it("ignore un x-forwarded-host forgé sans proxy de confiance", () => {
    const forged = request({ origin: "https://evil.example", "x-forwarded-host": "evil.example" })
    expect(isSameOrigin(forged, {})).toBe(false)
    expect(isSameOrigin(request({ origin: "https://shop.example" }), {})).toBe(true)
  })

  it("derrière un proxy de confiance, lit la première valeur transmise", () => {
    const proxied = request(
      {
        origin: "https://public.example",
        "x-forwarded-host": "public.example, internal:3000",
        "x-forwarded-proto": "https, http",
      },
      "http://internal:3000/rpc/x",
    )
    expect(isSameOrigin(proxied, { TRUSTED_PROXY: "1" })).toBe(true)
  })

  it("répond FORBIDDEN dans le format du client oRPC, dans la langue demandée", async () => {
    const response = forbiddenRpcResponse("fr")
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      json: { code: "FORBIDDEN", message: "Accès refusé." },
    })
    expect(await forbiddenRpcResponse("en").json()).toMatchObject({
      json: { message: "Access denied." },
    })
  })
})

describe("adresse IP de confiance", () => {
  it("ignore un x-forwarded-for que rien ne garantit", () => {
    const forged = new Headers({ "x-forwarded-for": "192.0.2.1" })
    expect(clientKeyFrom(forged, "vercel")).toBe("anonymous")
    expect(clientKeyFrom(forged, "none")).toBe("anonymous")
  })

  it("borne la longueur de la clé", () => {
    const long = new Headers({ "x-real-ip": "a".repeat(500) })
    expect(clientKeyFrom(long, "proxy")).toHaveLength(64)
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

import { NextRequest } from "next/server"
import { describe, expect, it } from "vitest"

import { proxy } from "@/proxy"

describe("accès aux routes administrateur sans session", () => {
  it.each(["/admin/login", "/admin/reinitialiser-mot-de-passe"])(
    "autorise la page publique %s",
    (path) => {
      const response = proxy(new NextRequest(`https://boutique.example${path}`))
      expect(response.headers.get("location")).toBeNull()
      expect(response.headers.get("x-middleware-next")).toBe("1")
    },
  )

  it.each([
    "/admin",
    "/admin/produits",
    "/admin/login/autre",
    "/admin/login/mot-de-passe-oublie",
    "/admin/login/reinitialiser",
    "/admin/reinitialiser-mot-de-passe/autre",
  ])("redirige la route protégée %s vers la connexion", (path) => {
    const response = proxy(new NextRequest(`https://boutique.example${path}`))
    expect(response.status).toBe(307)
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe("/admin/login")
  })

  it("laisse passer une route protégée si un cookie de session Supabase est présent", () => {
    const response = proxy(
      new NextRequest("https://boutique.example/admin/produits", {
        headers: { cookie: "sb-local-auth-token=present" },
      }),
    )
    expect(response.headers.get("location")).toBeNull()
    expect(response.headers.get("x-middleware-next")).toBe("1")
  })
})

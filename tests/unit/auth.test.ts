import { describe, expect, it } from "vitest"

import { isAuthorizedAdminEmail } from "@/server/auth/guard"
import { createMemoryAuthPort } from "@/server/auth/memory"

describe("garde e-mail administrateur", () => {
  it("autorise uniquement l'e-mail correspondant à ADMIN_EMAIL (insensible à la casse)", () => {
    expect(isAuthorizedAdminEmail("admin@example.com", "admin@example.com")).toBe(true)
    expect(isAuthorizedAdminEmail("  ADMIN@example.com ", "admin@example.com")).toBe(true)
    expect(isAuthorizedAdminEmail("autre@example.com", "admin@example.com")).toBe(false)
    expect(isAuthorizedAdminEmail(undefined, "admin@example.com")).toBe(false)
    expect(isAuthorizedAdminEmail("admin@example.com", undefined)).toBe(false)
  })
})

describe("adaptateur Auth mémoire", () => {
  it("connecte un utilisateur valide, expose sa session puis le déconnecte", async () => {
    const auth = createMemoryAuthPort([{ email: "admin@example.com", password: "secret-password" }])

    expect(await auth.getSession()).toBeNull()
    expect(await auth.signIn("admin@example.com", "mauvais")).toEqual({
      ok: false,
      reason: "invalid_credentials",
    })

    const ok = await auth.signIn("admin@example.com", "secret-password")
    expect(ok.ok).toBe(true)
    expect((await auth.getSession())?.email).toBe("admin@example.com")

    await auth.signOut()
    expect(await auth.getSession()).toBeNull()
  })
})

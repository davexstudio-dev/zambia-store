import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"

import {
  adminEmail,
  adminPassword,
  asNewVisitor,
  ensureAdminUser,
  hasLocalSupabase,
  serviceRoleKey,
  supabaseUrl,
} from "./helpers/admin"

test.describe("Connexion administrateur", () => {
  test.beforeEach(async ({ page }) => {
    await asNewVisitor(page)
  })

  test("affiche le formulaire et permet d'afficher/masquer le mot de passe", async ({ page }) => {
    await page.goto("/admin/login")
    await expect(page.getByRole("heading", { name: "Connexion administrateur" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Retour à la boutique" })).toHaveAttribute(
      "href",
      "/fr",
    )
    await expect(page.getByRole("link", { name: "Mot de passe oublié ?" })).toHaveAttribute(
      "href",
      "/admin/login/mot-de-passe-oublie",
    )

    const passwordInput = page.getByLabel("Mot de passe", { exact: true })
    await passwordInput.fill("Secret-123")
    await expect(passwordInput).toHaveAttribute("type", "password")

    const toggle = page.getByRole("button", { name: "Afficher le mot de passe" })
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await toggle.click()

    await expect(passwordInput).toHaveAttribute("type", "text")
    const hideToggle = page.getByRole("button", { name: "Masquer le mot de passe" })
    await expect(hideToggle).toHaveAttribute("aria-pressed", "true")
    await hideToggle.click()
    await expect(passwordInput).toHaveAttribute("type", "password")
  })

  test("affiche les erreurs de validation sur saisie invalide", async ({ page }) => {
    await page.goto("/admin/login")
    await page.getByLabel("Adresse e-mail").fill("pas-un-email")
    await page.getByRole("button", { name: /connexion|se connecter/i }).click()

    await expect(page.locator("#admin-email")).toHaveAttribute("aria-invalid", "true")
    await expect(page.locator("#admin-password")).toHaveAttribute("aria-invalid", "true")

    await page.getByLabel("Adresse e-mail").fill("admin@zambia-store.ci")
    await expect(page.locator("#admin-email")).not.toHaveAttribute("aria-invalid", "true")
  })

  test("valide les erreurs sur mot de passe oublié et réinitialisation", async ({ page }) => {
    await page.goto("/admin/login")
    await page.getByRole("link", { name: "Mot de passe oublié ?" }).click()
    await expect(page).toHaveURL(/\/admin\/login\/mot-de-passe-oublie$/)
    await expect(page.getByRole("heading", { name: "Mot de passe oublié" })).toBeVisible()

    await page.goto("/admin/login/reinitialiser")
    await expect(page.getByRole("heading", { name: "Nouveau mot de passe" })).toBeVisible()

    await page.getByLabel("Nouveau mot de passe").fill("MotDePasse123!")
    await page.getByLabel("Confirmer le mot de passe").fill("AutreMotDePasse123!")
    await page.getByRole("button", { name: "Modifier le mot de passe" }).click()
    await expect(
      page.getByRole("alert").filter({ hasText: "Les mots de passe ne correspondent pas." }),
    ).toBeVisible()

    await page.getByLabel("Confirmer le mot de passe").fill("MotDePasse123!")
    await page.getByRole("button", { name: "Modifier le mot de passe" }).click()
    await expect(
      page.getByRole("alert").filter({ hasText: "Le lien est invalide ou a expiré" }),
    ).toBeVisible()
    await expect(page.getByRole("link", { name: "Demander un nouveau lien" })).toBeVisible()
  })

  test.describe("avec Supabase local", () => {
    test.skip(!hasLocalSupabase, "needs a local Supabase stack")

    test.beforeAll(async () => {
      await ensureAdminUser()
    })

    test("refuse un mauvais mot de passe et un e-mail non autorisé", async ({ page }) => {
      await page.goto("/admin/login")

      await page.getByLabel("Adresse e-mail").fill(adminEmail)
      await page.getByLabel("Mot de passe", { exact: true }).fill("Mauvais-mot-de-passe-1")
      await page.getByRole("button", { name: /connexion|se connecter|réessayer/i }).click()

      await expect(
        page
          .getByRole("alert")
          .filter({ hasText: "Identifiants invalides ou compte non autorisé." }),
      ).toBeVisible()
      await expect(page).toHaveURL(/\/admin\/login$/)

      await page.getByLabel("Adresse e-mail").fill("intrus@zambia-store.ci")
      await page.getByLabel("Mot de passe", { exact: true }).fill(adminPassword)
      await page.getByRole("button", { name: /connexion|se connecter|réessayer/i }).click()

      await expect(
        page
          .getByRole("alert")
          .filter({ hasText: "Identifiants invalides ou compte non autorisé." }),
      ).toBeVisible()
      await expect(page).toHaveURL(/\/admin\/login$/)
    })

    test("bloque après 5 tentatives échouées (rate limit)", async ({ page }) => {
      const rateLimitedVisitor = `rl-${randomUUID()}`
      await page.unrouteAll({ behavior: "wait" })
      await asNewVisitor(page, rateLimitedVisitor)

      await page.goto("/admin/login")
      await page.getByLabel("Adresse e-mail").fill("intrus@zambia-store.ci")
      await page.getByLabel("Mot de passe", { exact: true }).fill("Mauvais-1")

      for (let attempt = 1; attempt <= 5; attempt++) {
        await page.locator('button[type="submit"]').click()
        await expect(
          page
            .getByRole("alert")
            .filter({ hasText: "Identifiants invalides ou compte non autorisé." }),
        ).toBeVisible()
      }

      await page.locator('button[type="submit"]').click()
      await expect(
        page.getByRole("alert").filter({ hasText: "Trop de tentatives. Réessayez plus tard." }),
      ).toBeVisible()
    })

    test("connecte l'administrateur, conserve la session et déconnecte", async ({ page }) => {
      await page.goto("/admin/login")
      await page.getByLabel("Adresse e-mail").fill(adminEmail)
      await page.getByLabel("Mot de passe", { exact: true }).fill(adminPassword)
      await page.getByRole("button", { name: /connexion|se connecter/i }).click()

      await page.waitForURL(/\/admin$/)
      await expect(page.getByRole("heading", { name: "Administration", level: 1 })).toBeVisible()

      await page.reload()
      await expect(page).toHaveURL(/\/admin$/)
      await expect(page.getByRole("heading", { name: "Administration", level: 1 })).toBeVisible()

      await page.getByRole("button", { name: "Menu administrateur" }).click()
      await page.getByRole("menuitem", { name: "Se déconnecter" }).click()
      await page.waitForURL(/\/admin\/login$/)

      await page.goto("/admin")
      await expect(page).toHaveURL(/\/admin\/login$/)
    })

    test("envoie une demande de réinitialisation de mot de passe", async ({ page }) => {
      await page.goto("/admin/login/mot-de-passe-oublie")
      await page.getByLabel("Adresse e-mail").fill(`reset-${randomUUID()}@zambia-store.ci`)
      await page.getByRole("button", { name: "Envoyer le lien" }).click()

      await expect(page.getByRole("status")).toContainText(
        "Si un compte correspond à cette adresse",
      )
    })

    test("réinitialise le mot de passe via le lien e-mail et permet la connexion", async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "modifies the shared admin password")

      const mailpitUrl = "http://127.0.0.1:54324"
      const probe = await fetch(`${mailpitUrl}/api/v1/messages`).catch(() => null)
      test.skip(!probe?.ok, "Mailpit is not reachable")

      await fetch(`${mailpitUrl}/api/v1/messages`, { method: "DELETE" })
      const newPassword = "Local-test-only-password-2"

      try {
        await page.goto("/admin/login/mot-de-passe-oublie")
        await page.getByLabel("Adresse e-mail").fill(adminEmail)
        await page.getByRole("button", { name: "Envoyer le lien" }).click()
        await expect(page.getByRole("status")).toContainText(
          "Si un compte correspond à cette adresse",
        )

        let resetLink: string | null = null
        await expect
          .poll(async () => {
            const listRes = await fetch(`${mailpitUrl}/api/v1/messages`)
            if (!listRes.ok) return null
            const list = (await listRes.json()) as {
              messages?: Array<{ ID: string; To?: Array<{ Address?: string }> }>
            }
            const match = list.messages?.find((m) =>
              m.To?.some((t) => t.Address?.toLowerCase() === adminEmail.toLowerCase()),
            )
            if (!match) return null
            const msgRes = await fetch(`${mailpitUrl}/api/v1/message/${match.ID}`)
            if (!msgRes.ok) return null
            const msg = (await msgRes.json()) as { HTML?: string }
            const hrefMatch = msg.HTML?.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/)
            resetLink = hrefMatch?.[1]?.replaceAll("&amp;", "&") ?? null
            return resetLink
          })
          .not.toBeNull()

        if (!resetLink) throw new Error("Reset link not found in Mailpit")
        await page.goto(resetLink)
        await expect(page).toHaveURL(/\/admin\/login\/reinitialiser/)

        await page.getByLabel("Nouveau mot de passe").fill(newPassword)
        await page.getByLabel("Confirmer le mot de passe").fill(newPassword)
        await page.getByRole("button", { name: "Modifier le mot de passe" }).click()

        await expect(page.getByRole("status")).toContainText(
          "Votre mot de passe a été modifié. Vous pouvez vous connecter.",
        )

        await page.getByRole("link", { name: "Retour à la connexion" }).click()
        await page.getByLabel("Adresse e-mail").fill(adminEmail)
        await page.getByLabel("Mot de passe", { exact: true }).fill(newPassword)
        await page.getByRole("button", { name: /connexion|se connecter/i }).click()

        await page.waitForURL(/\/admin$/)
        await expect(page.getByRole("heading", { name: "Administration", level: 1 })).toBeVisible()
      } finally {
        const usersRes = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&per_page=100`, {
          headers: { apikey: serviceRoleKey, authorization: `Bearer ${serviceRoleKey}` },
        })
        if (usersRes.ok) {
          const data = (await usersRes.json()) as {
            users?: Array<{ id: string; email?: string }>
          }
          const adminUser = data.users?.find(
            (u) => u.email?.toLowerCase() === adminEmail.toLowerCase(),
          )
          if (adminUser) {
            await fetch(`${supabaseUrl}/auth/v1/admin/users/${adminUser.id}`, {
              method: "PUT",
              headers: {
                apikey: serviceRoleKey,
                authorization: `Bearer ${serviceRoleKey}`,
                "content-type": "application/json",
              },
              body: JSON.stringify({ password: adminPassword }),
            })
          }
        }
      }
    })
  })
})

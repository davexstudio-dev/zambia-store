import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"

import {
  adminEmail,
  adminPassword,
  asNewVisitor,
  ensureAdminUser,
  hasLocalSupabase,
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
    await expect(page.getByRole("button", { name: "Mot de passe oublié ?" })).toBeVisible()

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

  test("bascule vers le formulaire de mot de passe oublié", async ({ page }) => {
    await page.goto("/admin/login")
    await page.getByRole("button", { name: "Mot de passe oublié ?" }).click()
    await expect(page.locator("#admin-forgot-email")).toBeVisible()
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
      await page.goto("/admin/login")
      await page.getByRole("button", { name: "Mot de passe oublié ?" }).click()
      await page.locator("#admin-forgot-email").fill(`reset-${randomUUID()}@zambia-store.ci`)
      await page.locator('button[type="submit"]').click()

      await expect(page.getByRole("status")).toBeVisible()
    })
  })
})

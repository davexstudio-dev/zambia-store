import { expect, test } from "@playwright/test"

test("l'accueil négocie la langue et affiche le gabarit public", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveURL(/\/(fr|en)$/)
  await expect(page.getByRole("heading", { name: "ZAMBIA STORE", level: 1 })).toBeVisible()
  await expect(
    page.getByRole("link", { name: /Suivre ma commande|Track my order/i }).first(),
  ).toBeVisible()
  await expect(page.getByRole("link", { name: /SAV|support/i }).first()).toBeVisible()
})

test("/admin redirige vers /admin/login sans session Supabase", async ({ page }) => {
  await page.goto("/admin")
  await expect(page).toHaveURL(/\/admin\/login$/)
  await expect(page.getByLabel("Adresse e-mail")).toBeVisible()
  await expect(page.getByLabel("Mot de passe", { exact: true })).toBeVisible()
})

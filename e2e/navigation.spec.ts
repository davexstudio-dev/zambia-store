import { expect, test } from "@playwright/test"

test("l'accueil négocie la langue et affiche le gabarit public", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveURL(/\/(fr|en)$/)
  await expect(page.getByRole("heading", { name: "ZAMBIA STORE", level: 1 })).toBeVisible()
  // Le Rayon des quatre coupes suit toujours la Cabine, avec ou sans produit publié.
  const shelf = page.getByRole("region", { name: /Choisir par coupe|Shop by cut/ })
  await expect(shelf.getByRole("heading", { level: 3 })).toHaveCount(4)
  await expect(shelf.getByRole("heading", { level: 3 }).first()).toBeVisible()
  // Le suivi et le SAV restent accessibles depuis le pied de page, sur mobile comme sur bureau.
  const footer = page.getByRole("contentinfo")
  await expect(footer.getByLabel(/Numéro de commande|Order number/i)).toBeVisible()
  await expect(
    footer.getByRole("button", { name: /Suivre ma commande|Track my order/i }),
  ).toBeVisible()
  await expect(footer.getByRole("link", { name: /SAV|support/i })).toBeVisible()
})

test("le SAV garde son propre suivi, sans celui du pied de page", async ({ page }) => {
  for (const { path, own } of [
    { path: "/fr/sav", own: "Vous avez déjà un numéro de demande ?" },
    { path: "/en/sav", own: "Already have a request number?" },
  ]) {
    await page.goto(path)
    await expect(page.getByText(own)).toBeVisible()
    const footer = page.getByRole("contentinfo")
    await expect(footer.getByRole("link", { name: "Blog" })).toBeVisible()
    await expect(footer.getByRole("textbox")).toHaveCount(0)
    await expect(footer.getByRole("button")).toHaveCount(0)
  }
})

test("le panier s'ouvre dans un tiroir et bloque la page derrière", async ({ page }) => {
  await page.goto("/fr", { waitUntil: "networkidle" })
  const opener = page.getByRole("link", { name: "Panier (0)" })
  const drawer = page.getByRole("dialog", { name: "Votre panier" })
  await opener.click()
  await expect(drawer).toBeVisible()
  await expect(drawer).toHaveAttribute("aria-modal", "true")
  const width = page.viewportSize()?.width ?? 0
  await expect.poll(async () => (await drawer.boundingBox())?.width).toBe(Math.min(width, 448))
  await page.mouse.wheel(0, 600)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await drawer.getByRole("button", { name: "Fermer" }).click()
  await expect(drawer).toBeHidden()
  await expect(opener).toBeFocused()
  if (width > 448) {
    await opener.click()
    await expect(drawer).toBeVisible()
    await page.mouse.click(10, 300)
    await expect(drawer).toBeHidden()
  }
})

test("/admin redirige vers /admin/login sans session Supabase", async ({ page }) => {
  await page.goto("/admin")
  await expect(page).toHaveURL(/\/admin\/login$/)
  await expect(page.getByLabel("Adresse e-mail")).toBeVisible()
  await expect(page.getByLabel("Mot de passe", { exact: true })).toBeVisible()
})

test("le thème reste clair quand l'appareil est en mode sombre", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("/fr/sav")
  for (const label of ["Message", "Objet", "Numéro de commande (facultatif)"]) {
    const field = page.getByLabel(label, { exact: true })
    await expect(field).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
    await expect(field).toHaveCSS("padding-left", "16px")
    await field.focus()
    await expect(field).toHaveCSS("outline-style", "solid")
    await expect(field).toHaveCSS("outline-width", "2px")
  }
})

import { randomUUID } from "node:crypto"
import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"

/**
 * Full customer and administrator journeys against a local Supabase stack (`pnpm db:start`,
 * `pnpm db:migrate`, `pnpm db:seed`). Never runs against a remote project.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""
const adminEmail = process.env.ADMIN_EMAIL ?? ""
const adminPassword = "Local-test-only-password-1"
const enabled = /^http:\/\/127\.0\.0\.1:/.test(supabaseUrl) && !!serviceRoleKey && !!adminEmail

// A one-pixel PNG: the smallest file the server accepts as a payment proof.
const PROOF_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
)

if (!enabled && process.env.E2E_REQUIRE_SUPABASE) {
  throw new Error("E2E_REQUIRE_SUPABASE is set but no local Supabase stack is configured")
}
test.skip(!enabled, "needs a local Supabase stack")

test.beforeAll(async () => {
  if (!enabled) return
  const response = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      authorization: `Bearer ${serviceRoleKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ email: adminEmail, password: adminPassword, email_confirm: true }),
  })
  // 422: the account already exists from an earlier run.
  expect([200, 422]).toContain(response.status)
})

/** Each page is its own visitor, so one test cannot exhaust another's rate limit. */
async function asNewVisitor(page: Page) {
  const visitor = randomUUID()
  await page.route(/^http:\/\/127\.0\.0\.1:3102\//, (route) =>
    route.continue({ headers: { ...route.request().headers(), "x-real-ip": visitor } }),
  )
}

test.beforeEach(async ({ page }) => {
  await asNewVisitor(page)
  // These journeys cover a visitor who accepted; the refusal is covered in navigation.spec.ts.
  await page.addInitScript(() => window.localStorage.setItem("zambia-consent", "granted"))
})

/** No serious accessibility violation and no sideways scrolling. */
async function checkPage(page: Page) {
  // A target under the sticky header would be reported as too small: check from the top.
  await page.evaluate(() => window.scrollTo(0, 0))
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze()
  const serious = violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)
  expect(serious, page.url()).toEqual([])
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow, `horizontal overflow on ${page.url()}`).toBeLessThanOrEqual(0)
}

async function signIn(page: Page) {
  await asNewVisitor(page)
  await page.goto("/admin/login")
  await page.getByLabel("Adresse e-mail").fill(adminEmail)
  await page.getByLabel("Mot de passe", { exact: true }).fill(adminPassword)
  await page.getByRole("button", { name: /connexion|se connecter/i }).click()
  await page.waitForURL(/\/admin$/)
}

const card = (page: Page, text: string) =>
  page.locator('[data-slot="card"]').filter({ hasText: text })

test("a guest orders, sends a proof and follows the order to shipping", async ({
  page,
  browser,
  baseURL,
}) => {
  const customer = `Kɔfi Ɛhui ${randomUUID().slice(0, 8)}`

  await page.goto("/fr/catalogue")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await checkPage(page)

  await page.goto("/fr/produits/tee-uni-classique")
  await page.getByRole("button", { name: "L", exact: true }).click()
  await checkPage(page)
  await page.getByRole("button", { name: "Ajouter au panier" }).click()
  // L'ajout ouvre le tiroir du panier, avec le logo et le titre.
  const drawer = page.getByRole("dialog", { name: "Votre panier" })
  await expect(drawer.getByText("1 article", { exact: true })).toBeVisible()
  await expect(drawer.getByText("ZAMBIA STORE")).toBeVisible()
  await checkPage(page)
  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
  await page.getByRole("link", { name: "Panier (1)" }).click()
  await drawer.getByRole("link", { name: "Commander" }).click()
  await expect(page).toHaveURL(/\/fr\/panier#commande$/)
  await expect(drawer).toBeHidden()

  await page.getByLabel("Nom complet").fill(customer)
  await page.getByLabel("Téléphone").fill("+2250700000000")
  await page.getByLabel("Adresse ou point de livraison").fill("Cocody, Abidjan")
  await checkPage(page)
  await page.getByRole("button", { name: "Commander" }).click()

  const confirmation = page.getByText(/Commande enregistrée : ZB-\d{4}-\d+/)
  await expect(confirmation).toBeVisible()
  const orderNumber = (await confirmation.innerText()).match(/ZB-\d{4}-\d+/)?.[0] ?? ""
  await checkPage(page)

  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "Télécharger le reçu PDF" }).click()
  expect((await download).suggestedFilename()).toBe(`recu-${orderNumber}.pdf`)

  // The optional occasion question produces the matching card.
  await page.getByRole("button", { name: "Un cadeau" }).click()
  await expect(page.getByRole("img", { name: /carte de félicitations/i })).toBeVisible()

  await page.getByRole("link", { name: /Suivre ma commande et déposer ma preuve/ }).click()
  await page.getByRole("button", { name: orderNumber }).click()
  await page.getByLabel(/fichier|preuve/i).setInputFiles({
    name: "proof.png",
    mimeType: "image/png",
    buffer: PROOF_PNG,
  })
  await page.getByRole("button", { name: "Envoyer la preuve" }).click()
  await expect(page.getByText("Fichier reçu. Il sera vérifié à la main.")).toBeVisible()
  await checkPage(page)

  const adminContext = await browser.newContext({ baseURL })
  const admin = await adminContext.newPage()
  await signIn(admin)
  await admin.goto("/admin/commandes")
  const order = card(admin, orderNumber).first()
  await expect(order).toBeVisible()
  await checkPage(admin)

  const proofWindow = admin.waitForEvent("popup")
  await order.getByRole("button", { name: "Voir la preuve" }).click()
  await (await proofWindow).close()
  await order.getByRole("button", { name: "Accepter" }).click()
  await order.getByRole("button", { name: "Valider la commande" }).click()
  await order.getByLabel(`Transporteur, commande ${orderNumber}`).fill("Livreur test")
  await order.getByLabel(`Numéro de suivi, commande ${orderNumber}`).fill("TRK-1")
  await order.getByRole("button", { name: "Passer en suivi" }).click()
  await expect(order.getByText("En suivi", { exact: true })).toBeVisible()
  await adminContext.close()

  await page.getByRole("button", { name: "Actualiser" }).click()
  await expect(page.getByText("Livreur test")).toBeVisible()
})

test("an English visitor orders without an account", async ({ page }) => {
  await page.goto("/en/produits/tee-uni-classique")
  await page.getByRole("button", { name: "Add to cart" }).click()
  await page
    .getByRole("dialog", { name: "Your cart" })
    .getByRole("link", { name: "Checkout" })
    .click()
  await page.getByLabel("Full name").fill("Dummy Visitor")
  await page.getByLabel("Phone").fill("+2250500000000")
  await page.getByLabel("Delivery address or pickup point").fill("Plateau")
  await page.getByRole("button", { name: "Place order" }).click()
  await expect(page.getByText(/Order recorded: ZB-/)).toBeVisible()
  await checkPage(page)
})

test("a customer opens a support request and reads the answer", async ({
  page,
  browser,
  baseURL,
}) => {
  const subject = `Taille ${randomUUID().slice(0, 8)}`
  await page.goto("/fr/sav")
  await page.locator("#sav-subject").fill(subject)
  await page.locator("#sav-message").fill("Puis-je échanger la taille ?")
  await page.getByRole("button", { name: "Envoyer la demande" }).click()
  await expect(page.getByText(/SAV-\d{4}-\d+/).first()).toBeVisible()
  await checkPage(page)

  const adminContext = await browser.newContext({ baseURL })
  const admin = await adminContext.newPage()
  await signIn(admin)
  await admin.goto("/admin/sav")
  const thread = card(admin, subject).first()
  await thread.getByRole("textbox").fill("Oui, rapportez-le au point de retrait.")
  await thread.getByRole("button", { name: "Envoyer la réponse" }).click()
  await expect(thread.getByText("rapportez-le")).toBeVisible()
  await checkPage(admin)
  await adminContext.close()

  await page.getByRole("button", { name: "Actualiser" }).click()
  await expect(page.getByText("Oui, rapportez-le au point de retrait.")).toBeVisible()
})

test("the colour picked on the home page opens the product page", async ({ page }) => {
  for (const { path, color, cta } of [
    { path: "/fr", color: "Rouge latérite", cta: "Choisir ma taille" },
    { path: "/en", color: "Laterite red", cta: "Choose my size" },
  ]) {
    await page.goto(path)
    await page.getByRole("button", { name: color }).first().click()
    await page.getByRole("link", { name: cta }).click()
    await expect(page).toHaveURL(/\/produits\/[a-z-]+\?color=/)
    await expect(page.getByRole("button", { name: color })).toHaveAttribute("aria-pressed", "true")
  }
  await page.goto("/fr/produits/tee-uni-classique?color=unknown")
  await expect(page.locator('main button[aria-pressed="true"]').first()).toBeVisible()
})

test("public and administration pages are accessible and fit the screen", async ({ page }) => {
  test.slow()
  for (const path of [
    "/fr",
    "/en",
    "/fr/studio",
    "/fr/blog",
    "/fr/suivi",
    "/fr/panier",
    "/admin/login",
  ]) {
    await page.goto(path)
    await expect(page.getByRole("heading").first()).toBeVisible()
    await checkPage(page)
  }
  await signIn(page)
  for (const path of [
    "/admin",
    "/admin/produits",
    "/admin/couleurs",
    "/admin/emails",
    "/admin/etude",
    "/admin/publications",
    "/admin/taches",
    "/admin/parametres",
  ]) {
    await page.goto(path)
    await expect(page.getByRole("heading").first()).toBeVisible()
    await page.waitForLoadState("networkidle")
    await checkPage(page)
  }
})

test("administration pages send a visitor to the login screen", async ({ page }) => {
  await page.goto("/admin/commandes")
  await page.getByRole("heading").first().waitFor()
  await expect(page.getByText(/ZB-\d{4}-\d+/)).toHaveCount(0)
})

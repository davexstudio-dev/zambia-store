import { randomUUID } from "node:crypto"
import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"
import postgres from "postgres"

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

const mailbox = "http://127.0.0.1:54324"

function localDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL ?? ""
  if (!databaseUrl || new URL(databaseUrl).hostname !== "127.0.0.1") {
    throw new Error("Recovery tests require the disposable local database")
  }
  return databaseUrl
}

async function mailboxIds() {
  const response = await fetch(
    `${mailbox}/api/v1/search?query=${encodeURIComponent(`to:${adminEmail}`)}&limit=50`,
  )
  expect(response.ok, "Local Mailpit must be running").toBe(true)
  const result = (await response.json()) as { messages?: { ID: string }[] }
  return (result.messages ?? []).map((message) => message.ID)
}

async function nextRecoveryLink(previous: Set<string>) {
  let id: string | undefined
  await expect
    .poll(
      async () => {
        id = (await mailboxIds()).find((candidate) => !previous.has(candidate))
        return !!id
      },
      { timeout: 30_000 },
    )
    .toBe(true)
  const message = await fetch(`${mailbox}/api/v1/message/${id}`)
  expect(message.ok).toBe(true)
  const mail = (await message.json()) as { HTML?: string }
  const href = mail.HTML?.match(/href=["']([^"']+)["']/i)?.[1]?.replaceAll("&amp;", "&")
  if (!href) throw new Error("Recovery link missing from local email")
  const link = new URL(href)
  expect(link.origin).toBe(supabaseUrl)
  expect(link.pathname).toBe("/auth/v1/verify")
  return link
}

async function requestRecovery(page: Page) {
  // Reset only this account's local test limit so retries and both viewports remain independent.
  const sql = postgres(localDatabaseUrl(), { max: 1 })
  try {
    const key = `password-reset:account:${adminEmail.trim().toLowerCase()}`
    await sql`delete from rate_limits where key = ${key}`
  } finally {
    await sql.end()
  }
  // The local Auth configuration permits one message per second for the same account.
  await page.waitForTimeout(1_100)
  await page.goto("/admin/login")
  await page.getByRole("button", { name: "Mot de passe oublié ?" }).click()
  await page.getByLabel("Adresse e-mail").fill(adminEmail)
  await page.getByRole("button", { name: "Envoyer le lien" }).click()
  await expect(page.getByRole("status")).toContainText("Si un compte administrateur correspond")
}

test("password recovery uses the mailed link once and permits a new login", async ({ page }) => {
  // The mailbox and account must be disposable; never operate on a hosted project.
  expect(new URL(supabaseUrl).hostname).toBe("127.0.0.1")
  const headers = { apikey: serviceRoleKey, authorization: `Bearer ${serviceRoleKey}` }
  const accounts = await fetch(`${supabaseUrl}/auth/v1/admin/users?per_page=1000`, { headers })
  expect(accounts.ok).toBe(true)
  const users = (await accounts.json()) as { users: { id: string; email: string }[] }
  const admin = users.users.find((user) => user.email.toLowerCase() === adminEmail.toLowerCase())
  expect(admin).toBeDefined()
  if (!admin) throw new Error("Local administrator not found")

  async function setLocalPassword(password: string) {
    const response = await fetch(`${supabaseUrl}/auth/v1/admin/users/${admin?.id}`, {
      method: "PUT",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ password }),
    })
    expect(response.ok).toBe(true)
  }

  await setLocalPassword(adminPassword)
  try {
    const previous = new Set(await mailboxIds())
    await requestRecovery(page)
    const link = await nextRecoveryLink(previous)

    await page.goto(link.toString())
    await expect(page.getByLabel("Nouveau mot de passe")).toBeVisible()
    await expect.poll(() => new URL(page.url()).hash).toBe("")
    const newPassword = "Local-test-only-new-password-2"
    await page.getByLabel("Nouveau mot de passe").fill(newPassword)
    await page.getByLabel("Confirmer le mot de passe").fill(newPassword)
    await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click()
    await expect(page).toHaveURL(/\/admin\/login/)
    await expect(
      page.getByRole("status").filter({
        hasText: "Mot de passe modifié. Connectez-vous avec le nouveau.",
      }),
    ).toBeVisible()
    await page.getByLabel("Adresse e-mail").fill(adminEmail)
    await page.getByLabel("Mot de passe", { exact: true }).fill(newPassword)
    await page.getByRole("button", { name: "Se connecter" }).click()
    await expect(page).toHaveURL(/\/admin$/)

    // The original email's one-time verification link must not establish another recovery session.
    await page.goto(link.toString())
    await expect(page.getByRole("alert").filter({ hasText: "invalide ou expiré" })).toBeVisible()
  } finally {
    await setLocalPassword(adminPassword)
  }
})

test("an expired recovery email is refused by Supabase", async ({ page }, testInfo) => {
  // Link expiry is independent of the browser viewport.
  test.skip(testInfo.project.name !== "chromium", "expiry is independent of the browser viewport")
  const previous = new Set(await mailboxIds())
  await requestRecovery(page)
  const link = await nextRecoveryLink(previous)
  const sql = postgres(localDatabaseUrl(), { max: 1 })
  try {
    // Age only this local account's recovery request; no wait and no global Auth configuration change.
    const updated = await sql`
      update auth.users set recovery_sent_at = now() - interval '2 hours'
      where lower(email) = lower(${adminEmail}) returning id
    `
    expect(updated).toHaveLength(1)
  } finally {
    await sql.end()
  }
  await page.goto(link.toString())
  await expect(page.getByRole("alert").filter({ hasText: "invalide ou expiré" })).toBeVisible()
})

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

  // The generic card is there before any answer, and can be downloaded.
  await expect(page.getByRole("img", { name: /carte de félicitations/i })).toBeVisible()
  const cardDownload = page.waitForEvent("download")
  await page.getByRole("link", { name: "Télécharger la carte" }).click()
  expect((await cardDownload).suggestedFilename()).toBe("zambia-store-card.png")

  // The study needs no occasion; a failed send keeps the answers and offers a retry.
  await page.getByText("Trois questions de plus (facultatif)").click()
  await page.getByLabel("Coupe préférée").selectOption("oversize")
  await page.route("**/rpc/survey/submit", (route) => route.abort())
  await page.getByRole("button", { name: "Envoyer mes réponses" }).click()
  await expect(page.getByText("Votre réponse n'a pas pu être enregistrée.")).toBeVisible()
  await expect(page.getByLabel("Coupe préférée")).toHaveValue("oversize")
  await page.unroute("**/rpc/survey/submit")
  await page.getByRole("button", { name: "Réessayer" }).click()
  await expect(page.getByText("Merci, votre réponse est enregistrée.")).toBeVisible()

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
  // Choosing an occasion personalises the card.
  await page.getByRole("button", { name: "A gift" }).click()
  await expect(page.getByRole("img", { name: /congratulations card — A gift/i })).toHaveAttribute(
    "src",
    /occasion=cadeau/,
  )
  await page.getByRole("button", { name: "Send my answers" }).click()
  await expect(page.getByText("Thank you, your answer is saved.")).toBeVisible()
  await checkPage(page)
})

test("a group order is priced line by line, from the sheet to the server", async ({ page }) => {
  await page.goto("/fr/produits/tee-uni-classique")
  await page.getByRole("button", { name: "Commande groupée" }).click()
  const sheet = page.getByRole("dialog", { name: "Commande groupée" })
  await sheet.getByRole("button", { name: "Ajouter une ligne" }).click()
  await sheet.getByLabel("Matière ligne 2").selectOption("coton_240")
  await sheet.getByLabel("Coupe ligne 2").selectOption("oversize")
  await sheet.getByRole("button", { name: "Ajouter une ligne" }).click()
  await sheet.getByRole("button", { name: "Supprimer la ligne 3" }).click()
  await expect(sheet.getByLabel(/^Quantité ligne/)).toHaveCount(2)
  await checkPage(page)
  await sheet.getByRole("button", { name: "Ajouter le lot au panier" }).click()

  // 8 500 + (8 500 + 2 000 + 1 500)
  await page.goto("/fr/panier")
  await expect(page.getByText(/20.500.FCFA/).first()).toBeVisible()
  await page.getByLabel("Nom complet").fill("Équipe Test")
  await page.getByLabel("Téléphone").fill("+2250700000000")
  await page.getByLabel("Adresse ou point de livraison").fill("Cocody, Abidjan")
  await page.getByRole("button", { name: "Commander" }).click()
  await expect(page.getByText(/Commande enregistrée : ZB-/)).toBeVisible()
  // The total shown now comes from the server.
  await expect(page.getByText(/20.500.FCFA/).first()).toBeVisible()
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

test("the product is shown from four angles and in a 3D view that turns", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/fr/produits/tee-uni-classique")
  await page.getByRole("button", { name: "Côté" }).click()
  await expect(page.getByRole("img", { name: /Aperçu 2D Côté/ })).toBeVisible()

  await page.getByRole("button", { name: "Activer la vue 3D" }).click()
  const viewer = page.getByTestId("three-d-canvas")
  await expect(viewer.locator("canvas")).toBeVisible()
  await expect(viewer).toHaveAccessibleName(/180 g\/m²/)
  await viewer.scrollIntoViewIfNeeded()
  const before = await viewer.screenshot()
  const box = await viewer.boundingBox()
  if (!box) throw new Error("no 3D viewer box")
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  expect((await viewer.screenshot()).equals(before)).toBe(false)
  await checkPage(page)

  await page.getByRole("button", { name: "Revenir à la vue 2D" }).click()
  await expect(page.getByRole("button", { name: "Côté" })).toBeVisible()
})

test("the catalogue filters narrow the list at once and reset", async ({ page }) => {
  await page.goto("/fr/catalogue")
  const items = page.locator("main ul > li")
  await expect(items).toHaveCount(4)
  await page.getByLabel("Coupe", { exact: true }).selectOption("polo")
  await expect(items).toHaveCount(1)
  await page.getByRole("button", { name: "Réinitialiser les filtres" }).click()
  await page.getByLabel("Matière").selectOption("coton_280")
  await expect(items).toHaveCount(1)
  await page.getByRole("button", { name: "Réinitialiser les filtres" }).click()
  await page.getByLabel("Prix maximum (FCFA)").fill("9000")
  await expect(items).toHaveCount(2)
  await page.getByRole("button", { name: "Réinitialiser les filtres" }).click()
  await page.getByLabel("Trier").selectOption("price_desc")
  await expect(items.first()).toContainText("Oversize Épais")
  await expect(page.getByLabel("Couleur", { exact: true }).locator("option")).toHaveCount(5)
  await checkPage(page)
})

test("the studio draws new designs on each load and a keyword brings them back", async ({
  page,
}) => {
  const seed = () => page.getByText(/Graine en cours : [A-Z0-9]+/).innerText()
  await page.goto("/fr/studio")
  const first = await seed()
  await page.reload()
  expect(await seed()).not.toBe(first)

  const drawing = () => page.getByRole("img", { name: /Aperçu du tee-shirt/ }).innerHTML()
  const keyword = page.getByLabel("Mot-clé du motif")
  await keyword.fill("lagune")
  const wanted = (await drawing()).replaceAll(/id="[^"]*"|url\([^)]*\)/g, "")
  await page.reload()
  await seed()
  await keyword.fill("lagune")
  expect((await drawing()).replaceAll(/id="[^"]*"|url\([^)]*\)/g, "")).toBe(wanted)
  await page.getByRole("button", { name: "Régénérer" }).click()
  await expect(keyword).toHaveValue("")
})

test("an administrator replaces a payment number and reads the real counters", async ({ page }) => {
  await signIn(page)
  await page.goto("/admin/parametres")
  const wave = page.getByRole("form", { name: "Wave" })
  await wave.getByRole("textbox").fill("+225 07 11 22 33 44")
  await wave.getByRole("button", { name: "Remplacer" }).click()
  await expect(wave.getByText("•••• 3344")).toBeVisible()
  await expect(page.getByText("07 11 22 33 44")).toHaveCount(0)
  await checkPage(page)
  // Leaves the demonstration value for the other journeys.
  await wave.getByRole("button", { name: "Retirer" }).click()
  await expect(wave.getByText(/Non configuré/)).toBeVisible()

  await page.goto("/admin")
  await expect(page.getByText("Preuves en attente")).toBeVisible()
  await expect(page.getByText("SANDBOX", { exact: true })).toBeVisible()
  await checkPage(page)

  await page.goto("/admin/publications")
  await expect(page.getByText("SIMULÉ").first()).toBeVisible()
})

test("a forgotten password is asked for without telling whether the account exists", async ({
  page,
}) => {
  await page.goto("/admin/login")
  await page.getByRole("button", { name: "Mot de passe oublié ?" }).click()
  await page.getByLabel("Adresse e-mail").fill(`inconnu-${randomUUID()}@example.com`)
  await checkPage(page)
  await page.getByRole("button", { name: "Envoyer le lien" }).click()
  await expect(page.getByRole("status")).toContainText("Si un compte administrateur correspond")
  await page.getByRole("button", { name: "Retour à la connexion" }).click()
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible()
})

test("the reset page refuses a missing or forged link", async ({ page }) => {
  const refused = page.getByRole("alert").filter({ hasText: "invalide ou expiré" })
  await page.goto("/admin/reinitialiser-mot-de-passe")
  await expect(refused).toBeVisible()
  await checkPage(page)

  await page.goto("about:blank")
  await page.goto(
    "/admin/reinitialiser-mot-de-passe#access_token=faux&refresh_token=faux&type=recovery",
  )
  await page.getByLabel("Nouveau mot de passe").fill("un-mot-de-passe-long")
  await expect(page).toHaveURL(/reinitialiser-mot-de-passe$/)
  await checkPage(page)
  await page.getByLabel("Confirmer le mot de passe").fill("un-mot-de-passe-long")
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click()
  await expect(refused).toBeVisible()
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

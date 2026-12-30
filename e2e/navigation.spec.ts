import { expect, type Page, test } from "@playwright/test"

const grantConsent = (page: Page) =>
  page.addInitScript(() => window.localStorage.setItem("zambia-consent", "granted"))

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
  await grantConsent(page)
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
  await grantConsent(page)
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
  await grantConsent(page)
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

test("avant consentement, seul le catalogue public est utilisable et rien n'est enregistré", async ({
  page,
}) => {
  await page.goto("/fr/catalogue", { waitUntil: "networkidle" })
  await expect(page.getByRole("heading", { name: "Catalogue", level: 1 })).toBeVisible()
  const banner = page.getByRole("region", { name: "Consentement" })
  await expect(banner).toBeVisible()
  for (const path of ["/fr/panier", "/fr/suivi", "/fr/sav", "/fr/studio"]) {
    await page.goto(path, { waitUntil: "networkidle" })
    await expect(page.getByText("demandent votre accord")).toBeVisible()
  }
  expect(await page.evaluate(() => window.localStorage.length)).toBe(0)
  await banner.getByRole("button", { name: "Accepter" }).click()
  await expect(banner).toBeHidden()
  await expect(page.getByText("demandent votre accord")).toBeHidden()
  await page.reload()
  await expect(banner).toBeHidden()
})

test("un cookie de session factice ne montre jamais le back-office", async ({ page, context }) => {
  await context.addCookies([
    { name: "sb-local-auth-token", value: "forged", url: "http://127.0.0.1:3102" },
  ])
  // What the server sends, then where the browser ends up.
  const response = await context.request.get("/admin/commandes")
  expect(await response.text()).not.toContain("Preuves de paiement")
  await page.goto("/admin/commandes")
  await expect(page).toHaveURL(/\/admin\/login$/)
})

test("les réponses portent les en-têtes de sécurité", async ({ request }) => {
  const headers = (await request.get("/fr")).headers()
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'")
  expect(headers["content-security-policy"]).toContain("script-src-attr 'none'")
  expect(headers["strict-transport-security"]).toContain("max-age=")
  const refused = await request.post("/rpc/health/check", {
    headers: { origin: "https://evil.example" },
    data: { json: null },
  })
  expect(refused.status()).toBe(403)
})

test("hors ligne, le catalogue déjà consulté reste lisible avec un badge", async ({
  page,
  context,
}) => {
  await grantConsent(page)
  await page.goto("/fr/catalogue", { waitUntil: "networkidle" })
  // Le service worker enregistre la page puis ses fichiers : attendre qu'elle soit en cache.
  await page.waitForFunction(async () => !!(await caches.match(`${location.origin}/fr/catalogue`)))
  await page.waitForLoadState("networkidle")
  await context.setOffline(true)
  await expect(page.getByRole("status").filter({ hasText: "Hors ligne" })).toBeVisible()
  await page.reload()
  await expect(page.getByRole("heading", { name: "Catalogue", level: 1 })).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByRole("status").filter({ hasText: "Hors ligne" })).toBeHidden()
})

test("aucun cookie ni donnée avant le consentement", async ({ page, context }) => {
  for (const path of ["/fr", "/en/catalogue", "/fr/suivi"]) {
    await page.goto(path, { waitUntil: "networkidle" })
  }
  expect(await context.cookies()).toEqual([])
  expect(await page.evaluate(() => window.localStorage.length)).toBe(0)
})

/** What the device still holds, apart from the answer to the consent question. */
const keptOnDevice = (page: Page) =>
  page.evaluate(async () => ({
    keys: Object.keys(window.localStorage).filter((key) => key !== "zambia-consent"),
    caches: await caches.keys(),
    workers: (await navigator.serviceWorker.getRegistrations()).length,
  }))

test("le retrait du consentement efface l'appareil, dans tous les onglets", async ({
  page,
  context,
}) => {
  await page.goto("/fr/catalogue", { waitUntil: "networkidle" })
  await page.getByRole("button", { name: "Accepter" }).click()
  await page.waitForFunction(async () => !!(await caches.match(`${location.origin}/fr/catalogue`)))
  await page.waitForLoadState("networkidle")

  const other = await context.newPage()
  await other.goto("/en/suivi", { waitUntil: "networkidle" })
  await expect(other.getByRole("button", { name: "Withdraw my consent" })).toBeVisible()

  await page.getByRole("button", { name: "Retirer mon consentement" }).click()
  await expect(other.getByText("need your consent")).toBeVisible()
  await expect.poll(() => keptOnDevice(page)).toEqual({ keys: [], caches: [], workers: 0 })

  // The worker may outlive its registration until the pages close: it must not cache again.
  await page.goto("/fr/blog", { waitUntil: "networkidle" })
  await expect.poll(() => keptOnDevice(page)).toEqual({ keys: [], caches: [], workers: 0 })
})

test("hors ligne, le coffre local montre le dernier état connu", async ({ page, context }) => {
  await grantConsent(page)
  await page.addInitScript(() =>
    window.localStorage.setItem(
      "zambia-order-vault",
      JSON.stringify({
        state: {
          entries: [
            {
              orderNumber: "ZB-2026-0001",
              trackingCode: "code-secret",
              savedAt: "2026-12-26T12:00:00.000Z",
              snapshot: { status: "validee", totalFcfa: 9000, seenAt: "2026-12-26T12:00:00.000Z" },
            },
          ],
        },
        version: 0,
      }),
    ),
  )
  await page.goto("/fr/suivi", { waitUntil: "networkidle" })
  await page.waitForFunction(async () => !!(await caches.match(`${location.origin}/fr/suivi`)))
  await page.waitForLoadState("networkidle")
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole("main").getByText("ZB-2026-0001")).toBeVisible()
  await expect(page.getByRole("main").getByText(/Dernier état connu/)).toBeVisible()
  await context.setOffline(false)
})

test("serveur injoignable en restant en ligne : « Connexion perdue »", async ({ page }) => {
  await grantConsent(page)
  await page.goto("/fr/suivi", { waitUntil: "networkidle" })
  await page.route("**/rpc/**", (route) => route.abort())
  const main = page.getByRole("main")
  await main.getByLabel("Numéro de commande").fill("ZB-2026-0001")
  await main.getByLabel("Code de suivi").fill("code-secret")
  await main.getByRole("button", { name: "Consulter ma commande" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Connexion perdue" })).toBeVisible()
})

test("une page qui plante affiche la frontière d'erreur, sans détail technique", async ({
  page,
}) => {
  await grantConsent(page)
  // A damaged vault: the tracking page throws while rendering it.
  await page.addInitScript(() =>
    window.localStorage.setItem("zambia-order-vault", '{"state":{"entries":null},"version":0}'),
  )
  await page.goto("/fr/suivi")
  const alert = page.getByRole("alert").filter({ hasText: "Une erreur est survenue" })
  await expect(alert).toBeVisible()
  await expect(alert.getByRole("button", { name: "Réessayer" })).toBeVisible()
  await expect(alert).not.toContainText("TypeError")
})

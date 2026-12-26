import { expect, test } from "@playwright/test"

test("l'accueil présente la boutique et ouvre le squelette de l'administration", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "ZAMBIA STORE", level: 1 })).toBeVisible()
  await expect(
    page.getByText("Boutique de tee-shirts : unis classiques et oversize."),
  ).toBeVisible()
  await page.getByRole("link", { name: "Administration" }).click()
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole("heading", { name: "Administration", level: 1 })).toBeVisible()
  await expect(
    page.getByText("L'authentification sera ajoutée à l'étape suivante.", { exact: false }),
  ).toBeVisible()
  await page.goBack()
  await expect(page.getByRole("heading", { name: "ZAMBIA STORE", level: 1 })).toBeVisible()
})

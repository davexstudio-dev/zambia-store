// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Modal } from "@/components/molecules/modal"
import { LoginModal } from "@/components/organisms/login-modal"
import { ProductPurchase } from "@/components/organisms/product-purchase"
import { PublicTemplate } from "@/components/templates/public-template"
import type { Locale } from "@/lib/i18n/config"
import type { PublicProductDetail } from "@/modules/catalog/domain"
import { useCartStore } from "@/stores/cart-store"
import { cleanup, fireEvent, render, screen, waitFor, within } from "./render"

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/fr",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("next/form", () => ({
  default: (props: React.ComponentProps<"form">) => <form {...props} />,
}))

const product: PublicProductDetail = {
  id: "p1",
  slug: "tee",
  name: "Tee Classique",
  description: "Coton.",
  category: "classique",
  basePriceFcfa: 10_000,
  isDemo: true,
  materials: [{ id: "coton", labelFr: "Coton", labelEn: "Cotton", supplementFcfa: 0 }],
  styles: [{ id: "classique", labelFr: "Classique", labelEn: "Classic", supplementFcfa: 0 }],
  sizes: ["M"],
  allowedCombinations: [{ materialId: "coton", styleId: "classique", size: "M" }],
}

const line = {
  productId: "p1",
  productName: "Tee Classique",
  colorId: null,
  colorLabel: "Standard",
  materialId: "coton",
  materialLabel: "Coton",
  styleId: "classique",
  styleLabel: "Classique",
  size: "M",
  quantity: 2,
  unitPriceFcfa: 10_000,
}

beforeEach(() => useCartStore.setState({ items: [], drawerOpen: false }))
afterEach(cleanup)

function shop(locale: Locale = "fr") {
  render(
    <PublicTemplate locale={locale}>
      <ProductPurchase colors={[]} locale={locale} product={product} />
    </PublicTemplate>,
  )
}

const digits = (element: HTMLElement) => element.textContent?.replace(/\s/g, "") ?? ""

beforeEach(() => {
  window.localStorage.setItem("zambia-consent", "granted")
})

describe("tiroir du panier", () => {
  it.each([
    ["le bouton", () => fireEvent.click(screen.getByRole("button", { name: "Fermer" }))],
    ["Échap", () => fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })],
  ])("s'ouvre depuis l'en-tête, se ferme avec %s et rend le focus", async (_, close) => {
    shop()
    const opener = screen.getByRole("link", { name: "Panier (0)" })
    opener.focus()
    expect(fireEvent.click(opener)).toBe(false)
    const dialog = await screen.findByRole("dialog", { name: "Votre panier" })
    expect(dialog.getAttribute("aria-modal")).toBe("true")
    expect(within(dialog).getByText("Votre panier est vide.")).toBeTruthy()
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))
    close()
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })

  it("laisse Ctrl + clic ouvrir la page Panier", () => {
    shop()
    const link = screen.getByRole("link", { name: "Panier (0)" })
    expect(link.getAttribute("href")).toBe("/fr/panier")
    link.addEventListener("click", (event) => event.preventDefault())
    fireEvent.click(link, { ctrlKey: true })
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it.each([
    [
      "fr",
      "Ajouter au panier",
      "Votre panier",
      "Commander",
      "Augmenter",
      "1 article",
      "2 articles",
    ],
    ["en", "Add to cart", "Your cart", "Checkout", "Increase", "1 item", "2 items"],
  ] as const)(
    "s'ouvre après un ajout et suit le panier (%s)",
    async (locale, add, title, order, more, one, two) => {
      shop(locale)
      fireEvent.click(screen.getByRole("button", { name: add }))
      const dialog = await screen.findByRole("dialog", { name: title })
      expect(within(dialog).getByText(one)).toBeTruthy()
      fireEvent.click(within(dialog).getByRole("button", { name: `${more} Tee Classique` }))
      expect(within(dialog).getByText(two)).toBeTruthy()
      expect(digits(dialog)).toMatch(/20[^\d]?000/)
      const checkout = within(dialog).getByRole("link", { name: order })
      expect(checkout.className).toContain("border-foreground")
      expect(checkout.className).not.toContain("border-transparent")
      expect(checkout.getAttribute("href")).toBe(`/${locale}/panier#commande`)
    },
  )

  it("retire une ligne, puis propose le catalogue", async () => {
    useCartStore.setState({ items: [{ ...line, id: "l1" }], drawerOpen: true })
    shop()
    const dialog = await screen.findByRole("dialog")
    fireEvent.click(within(dialog).getByRole("button", { name: "Supprimer Tee Classique, M" }))
    expect(within(dialog).queryByRole("link", { name: "Commander" })).toBeNull()
    expect(within(dialog).getByRole("link", { name: "Voir le catalogue" })).toBeTruthy()
  })

  it("se ferme quand la visiteuse revient en arrière", async () => {
    shop()
    fireEvent.click(screen.getByRole("link", { name: "Panier (0)" }))
    await screen.findByRole("dialog")
    fireEvent.popState(window)
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("n'enregistre jamais l'ouverture du tiroir", () => {
    useCartStore.setState({ items: [{ ...line, id: "l1" }], drawerOpen: true })
    const { state } = JSON.parse(localStorage.getItem("zambia-cart") ?? "{}")
    expect(Object.keys(state)).toEqual(["items"])
  })
})

describe("en-tête commun des modals", () => {
  const logoOf = (dialog: HTMLElement) => dialog.querySelector('[data-slot="brand-logo"]')

  it("montre le titre et le logo dans la connexion", async () => {
    render(<LoginModal onOpenChange={() => {}} open />)
    const dialog = await screen.findByRole("dialog", { name: "Connexion administrateur" })
    expect(logoOf(dialog)?.textContent).toBe("ZAMBIA STORE")
  })

  it.each(["Panier (0)", "Menu", /Lecteur audio/, "Commande groupée"])(
    "montre le titre et le logo depuis « %s »",
    async (name) => {
      shop()
      const [opener] = [
        ...screen.queryAllByRole("link", { name }),
        ...screen.queryAllByRole("button", { name }),
      ]
      fireEvent.click(opener as HTMLElement)
      const dialog = await screen.findByRole("dialog")
      expect(within(dialog).getByRole("heading", { level: 2 }).textContent).toBeTruthy()
      expect(logoOf(dialog)).toBeTruthy()
    },
  )

  it("accepte un autre logo", async () => {
    render(
      <Modal logo={<span>Autre logo</span>} open title="Titre">
        Contenu
      </Modal>,
    )
    const dialog = await screen.findByRole("dialog", { name: "Titre" })
    expect(within(dialog).getByText("Autre logo")).toBeTruthy()
    expect(logoOf(dialog)).toBeNull()
  })
})

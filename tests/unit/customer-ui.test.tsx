// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CartCheckoutPanel } from "@/components/organisms/cart-checkout-panel"
import { CatalogueMasterDetail } from "@/components/organisms/catalogue-master-detail"
import { HomeContent } from "@/components/organisms/home-content"
import { OrderTrackingPanel } from "@/components/organisms/order-tracking-panel"
import { ProductPurchase } from "@/components/organisms/product-purchase"
import { PublicSavPanel } from "@/components/organisms/public-sav-panel"
import { SiteFooter } from "@/components/organisms/site-footer"
import { rpc } from "@/lib/rpc-client"
import { formatFcfa, type PublicProductDetail } from "@/modules/catalog/domain"
import { resolvePaymentMethods } from "@/modules/orders/domain"
import { useCartStore } from "@/stores/cart-store"
import { useOrderVaultStore } from "@/stores/order-vault-store"
import { cleanup, fireEvent, render, screen, waitFor, within } from "./render"

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/fr" } }))
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => pathname.current,
}))
vi.mock("next/form", () => ({
  default: (props: React.ComponentProps<"form">) => <form {...props} />,
}))

vi.mock("@/lib/rpc-client", () => ({
  rpc: {
    survey: { submit: vi.fn() },
    orders: {
      create: vi.fn(),
      lookup: vi.fn(),
      requestProofUpload: vi.fn(),
      confirmProofUpload: vi.fn(),
    },
    sav: { create: vi.fn(), lookup: vi.fn(), reply: vi.fn() },
  },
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

const order = {
  id: "o1",
  orderNumber: "ZB-2026-0001",
  customerName: "Awa",
  customerPhone: "+2250700000000",
  deliveryAddress: "Cocody, Abidjan",
  status: "recue" as const,
  totalFcfa: 10_000,
  carrier: null,
  carrierTrackingNumber: null,
  shippingNote: null,
  lines: [],
  proofs: [],
  createdAt: "2026-12-26T12:00:00.000Z",
  updatedAt: "2026-12-26T12:00:00.000Z",
  paymentMethods: resolvePaymentMethods({}),
}

beforeEach(() => {
  window.localStorage.setItem("zambia-consent", "granted")
  vi.clearAllMocks()
  useCartStore.getState().clear()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

describe("cart and checkout", () => {
  it("puts the configured line in the cart and orders it by colour identifier", async () => {
    render(
      <ProductPurchase
        colors={[{ id: "c1", hex: "#090909", label: "Deep black" }]}
        locale="en"
        product={product}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: /add to cart/i }))
    expect(useCartStore.getState().items).toMatchObject([
      { productName: "Tee Classique", colorId: "c1", materialLabel: "Cotton", quantity: 1 },
    ])
    cleanup()

    vi.mocked(rpc.orders.create).mockResolvedValue({
      ...order,
      trackingCode: "secret-code",
    })
    render(<CartCheckoutPanel locale="en" />)
    fill(/full name/i, "Awa")
    fill(/phone/i, "+2250700000000")
    fill(/delivery/i, "Cocody, Abidjan")
    fireEvent.click(screen.getByRole("button", { name: /place order/i }))

    await screen.findByText("secret-code")
    const sent = vi.mocked(rpc.orders.create).mock.calls[0]?.[0]
    expect(sent?.idempotencyKey.length).toBeGreaterThanOrEqual(16)
    expect(sent?.lines).toEqual([
      {
        productId: "p1",
        colorId: "c1",
        materialId: "coton",
        styleId: "classique",
        size: "M",
        quantity: 1,
      },
    ])
    expect(useCartStore.getState().items).toEqual([])
  })

  it("keeps the same key on retry and renews it when the cart changes", async () => {
    useCartStore.getState().addItems([
      {
        productId: "p1",
        productName: "Tee",
        colorId: null,
        colorLabel: "Standard",
        materialId: "coton",
        materialLabel: "Cotton",
        styleId: "classique",
        styleLabel: "Classic",
        size: "M",
        quantity: 1,
        unitPriceFcfa: 10_000,
      },
    ])
    vi.mocked(rpc.orders.create).mockRejectedValue(new Error("network"))
    render(<CartCheckoutPanel locale="en" />)
    fill(/full name/i, "Awa")
    fill(/phone/i, "+2250700000000")
    fill(/delivery/i, "Cocody, Abidjan")
    const submit = () => fireEvent.click(screen.getByRole("button", { name: /place order/i }))
    const keyOf = (call: number) =>
      vi.mocked(rpc.orders.create).mock.calls[call]?.[0].idempotencyKey

    submit()
    await screen.findByRole("alert")
    await waitFor(() => screen.getByRole("button", { name: /place order/i }))
    submit()
    await waitFor(() => expect(rpc.orders.create).toHaveBeenCalledTimes(2))
    expect(keyOf(1)).toBe(keyOf(0))

    fill(/quantity/i, "3")
    await waitFor(() => screen.getByRole("button", { name: /place order/i }))
    submit()
    await waitFor(() => expect(rpc.orders.create).toHaveBeenCalledTimes(3))
    expect(keyOf(2)).not.toBe(keyOf(0))
  })
})

describe("order tracking", () => {
  async function openOrder(value: typeof order | Record<string, unknown>) {
    vi.mocked(rpc.orders.lookup).mockResolvedValue(value as typeof order)
    render(<OrderTrackingPanel locale="en" />)
    fill(/order number/i, "ZB-2026-0001")
    fill(/tracking code/i, "secret-code")
    fireEvent.click(screen.getByRole("button", { name: /view my order/i }))
    await screen.findByText(/payment proof/i)
  }

  it("uploads a proof to the signed address, then confirms it", async () => {
    vi.mocked(rpc.orders.requestProofUpload).mockResolvedValue({
      objectKey: "proofs/o1/x",
      uploadUrl: "https://storage.example/upload",
    })
    const put = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal("fetch", put)
    await openOrder(order)

    const file = new File(["%PDF-1.7"], "proof.pdf", { type: "application/pdf" })
    fireEvent.change(screen.getByLabelText(/proof file/i), { target: { files: [file] } })
    fireEvent.click(screen.getByRole("button", { name: /send proof/i }))

    await waitFor(() => expect(rpc.orders.confirmProofUpload).toHaveBeenCalled())
    expect(put).toHaveBeenCalledWith(
      "https://storage.example/upload",
      expect.objectContaining({ method: "PUT", body: file }),
    )
    expect(vi.mocked(rpc.orders.confirmProofUpload).mock.calls[0]?.[0]).toEqual({
      orderNumber: "ZB-2026-0001",
      trackingCode: "secret-code",
      objectKey: "proofs/o1/x",
    })
  })

  it("refuses a file that is too large before asking for an address", async () => {
    await openOrder(order)
    const file = new File(["x"], "proof.pdf", { type: "application/pdf" })
    Object.defineProperty(file, "size", { value: 6 * 1024 * 1024 })
    fireEvent.change(screen.getByLabelText(/proof file/i), { target: { files: [file] } })
    fireEvent.click(screen.getByRole("button", { name: /send proof/i }))
    expect((await screen.findByRole("alert")).textContent).toMatch(/5 MB/)
    expect(rpc.orders.requestProofUpload).not.toHaveBeenCalled()
  })

  it("shows the rejection reason and allows a new upload", async () => {
    await openOrder({
      ...order,
      proofs: [
        {
          id: "pr1",
          mimeType: "application/pdf",
          sizeBytes: 100,
          status: "rejetee",
          rejectionReason: "Amount does not match",
          createdAt: order.createdAt,
        },
      ],
    })
    expect(screen.getByText(/amount does not match/i)).toBeTruthy()
    expect(screen.getByLabelText(/proof file/i)).toBeTruthy()
  })
})

describe("proof rejected after an upload", () => {
  it("drops the received message once the proof is rejected", async () => {
    const proof = {
      id: "pr1",
      mimeType: "application/pdf",
      sizeBytes: 100,
      status: "en_attente" as const,
      rejectionReason: null,
      createdAt: order.createdAt,
    }
    vi.mocked(rpc.orders.requestProofUpload).mockResolvedValue({
      objectKey: "proofs/o1/x",
      uploadUrl: "https://storage.example/upload",
    })
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }))
    vi.mocked(rpc.orders.lookup)
      .mockResolvedValueOnce(order)
      .mockResolvedValueOnce({ ...order, proofs: [proof] })
      .mockResolvedValue({
        ...order,
        proofs: [{ ...proof, status: "rejetee", rejectionReason: "Wrong amount" }],
      })
    render(<OrderTrackingPanel locale="en" />)
    fill(/order number/i, "ZB-2026-0001")
    fill(/tracking code/i, "secret-code")
    fireEvent.click(screen.getByRole("button", { name: /view my order/i }))
    const file = new File(["%PDF-1.7"], "proof.pdf", { type: "application/pdf" })
    fireEvent.change(await screen.findByLabelText(/proof file/i), { target: { files: [file] } })
    fireEvent.click(screen.getByRole("button", { name: /send proof/i }))
    await screen.findByText(/file received/i)

    fireEvent.click(screen.getByRole("button", { name: /refresh|up to date/i }))
    await screen.findByText(/wrong amount/i)
    expect(screen.queryByText(/file received/i)).toBeNull()
    expect(screen.getByLabelText(/proof file/i)).toBeTruthy()
  })
})

describe("vault after a proof", () => {
  it("remembers the state read back after the upload", async () => {
    useOrderVaultStore.setState({
      entries: [{ orderNumber: order.orderNumber, trackingCode: "SECRET", savedAt: "2026-12-26" }],
    })
    vi.mocked(rpc.orders.lookup)
      .mockResolvedValueOnce(order)
      .mockResolvedValueOnce({ ...order, status: "validee" })
    vi.mocked(rpc.orders.requestProofUpload).mockResolvedValue({
      objectKey: "proofs/o1/x",
      uploadUrl: "https://storage.test/put",
    })
    vi.stubGlobal("fetch", async () => new Response(null, { status: 200 }))
    render(<OrderTrackingPanel initialOrderNumber={order.orderNumber} locale="en" />)
    fill(/tracking code/i, "SECRET")
    fireEvent.click(screen.getByRole("button", { name: /track|find|view/i }))
    const file = new File(["%PDF-1.7"], "proof.pdf", { type: "application/pdf" })
    fireEvent.change(await screen.findByLabelText(/proof file/i), { target: { files: [file] } })
    fireEvent.click(screen.getByRole("button", { name: /send proof/i }))
    await waitFor(() =>
      expect(useOrderVaultStore.getState().entries[0]?.snapshot?.status).toBe("validee"),
    )
  })
})

describe("support request", () => {
  function write() {
    render(<PublicSavPanel initialOrderNumber="ZB-2026-0001" locale="en" />)
    fill(/^message$/i, "The size is too small.")
    fill(/^subject$/i, "Size")
    fill(/email/i, "awa@example.com")
    fireEvent.click(screen.getByRole("button", { name: /send the request/i }))
  }

  it("sends the four fields, then shows the number and the secret code", async () => {
    vi.mocked(rpc.sav.create).mockResolvedValue({
      id: "s1",
      savNumber: "SAV-2026-0001",
      trackingCode: "secret-sav",
      status: "ouverte",
    })
    write()
    await screen.findByText("secret-sav")
    expect(screen.getByText("SAV-2026-0001")).toBeTruthy()
    expect(vi.mocked(rpc.sav.create).mock.calls[0]?.[0]).toEqual({
      subject: "Size",
      message: "The size is too small.",
      orderNumber: "ZB-2026-0001",
      email: "awa@example.com",
    })
  })

  it("shows the server refusal on the field it concerns", async () => {
    vi.mocked(rpc.sav.create).mockRejectedValue({
      code: "BAD_REQUEST",
      data: { issues: [{ path: ["email"], message: "Invalid email" }] },
    })
    write()
    expect((await screen.findByRole("alert")).textContent).toMatch(/email address/)
    expect(screen.getByLabelText(/email/i).getAttribute("aria-invalid")).toBe("true")
  })

  it.each([
    ["UNAUTHORIZED", /invalid request number/i],
    ["RATE_LIMITED", /too many attempts/i],
    [undefined, /connection/i],
  ])("explains why a request cannot be opened (%s)", async (code, message) => {
    vi.mocked(rpc.sav.lookup).mockRejectedValue(Object.assign(new Error("failed"), { code }))
    render(<PublicSavPanel locale="en" />)
    fill(/request number/i, "SAV-2026-0001")
    fill(/tracking code/i, "secret-sav")
    fireEvent.click(screen.getByRole("button", { name: /view the request/i }))
    expect((await screen.findByRole("alert")).textContent).toMatch(message)
  })

  it("opens an existing request and sends an answer with its key", async () => {
    const thread = {
      id: "s1",
      savNumber: "SAV-2026-0001",
      subject: "Size",
      orderNumber: null,
      status: "en_cours" as const,
      messages: [
        {
          id: "m1",
          authorRole: "admin" as const,
          body: "Bring it back.",
          createdAt: order.createdAt,
        },
      ],
      createdAt: order.createdAt,
      updatedAt: order.createdAt,
    }
    vi.mocked(rpc.sav.lookup).mockResolvedValue(thread)
    vi.mocked(rpc.sav.reply).mockResolvedValue(thread)
    render(<PublicSavPanel locale="en" />)
    fill(/request number/i, "SAV-2026-0001")
    fill(/tracking code/i, "secret-sav")
    fireEvent.click(screen.getByRole("button", { name: /view the request/i }))
    await screen.findByText("Bring it back.")
    fill(/your answer/i, "Thank you")
    fireEvent.click(screen.getByRole("button", { name: /reply/i }))
    await waitFor(() =>
      expect(vi.mocked(rpc.sav.reply).mock.calls[0]?.[0]).toEqual({
        savNumber: "SAV-2026-0001",
        trackingCode: "secret-sav",
        body: "Thank you",
      }),
    )
  })
})

describe("catalogue filters", () => {
  it("states which filter is active", () => {
    render(<CatalogueMasterDetail colors={[]} locale="en" products={[product]} />)
    const pressed = (name: string) =>
      screen.getByRole("button", { name }).getAttribute("aria-pressed")
    expect(pressed("Oversize")).toBe("false")
    fireEvent.click(screen.getByRole("button", { name: "Oversize" }))
    expect(pressed("Oversize")).toBe("true")
  })
})

describe("payment methods", () => {
  it("marks the fictional numbers DEMO and uses configured ones when present", () => {
    expect(resolvePaymentMethods({}).every((method) => method.isDemo)).toBe(true)
    const wave = resolvePaymentMethods({ wave: "+225 01 02 03 04 05" }).find((m) => m.id === "wave")
    expect(wave).toMatchObject({ value: "+225 01 02 03 04 05", isDemo: false })
  })
})

describe("Pied de page", () => {
  it.each([
    ["fr", "Numéro de commande", "Service après-vente (SAV)"],
    ["en", "Order number", "After-sales support"],
  ] as const)("mène au suivi et aux vraies pages (%s)", (locale, field, support) => {
    pathname.current = `/${locale}`
    render(<SiteFooter locale={locale} />)
    const input = screen.getByLabelText(field) as HTMLInputElement
    expect(input.name).toBe("order")
    expect(input.form?.getAttribute("action")).toBe(`/${locale}/suivi`)
    expect(screen.getByRole("link", { name: support }).getAttribute("href")).toBe(`/${locale}/sav`)
  })

  it.each([
    ["/fr/suivi", "fr"],
    ["/en/suivi", "en"],
    ["/fr/sav", "fr"],
    ["/en/sav", "en"],
  ] as const)("n'affiche ni champ ni bouton de suivi sur %s", (path, locale) => {
    pathname.current = path
    render(<SiteFooter locale={locale} />)
    expect(screen.queryByRole("textbox")).toBeNull()
    expect(screen.queryByRole("button")).toBeNull()
    expect(screen.getAllByRole("link")).toHaveLength(5)
  })

  it.each(["/fr/catalogue", "/fr/panier", "/fr/blog"])("garde le champ sur %s", (path) => {
    pathname.current = path
    render(<SiteFooter locale="fr" />)
    expect(screen.getByLabelText("Numéro de commande")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Suivre ma commande" })).toBeTruthy()
  })
})

describe("Accueil", () => {
  const oversize: PublicProductDetail = {
    ...product,
    id: "p2",
    slug: "tee-oversize",
    name: "Tee Oversize",
    category: "oversize",
    basePriceFcfa: 12_000,
    isDemo: false,
    styles: [{ id: "oversize", labelFr: "Oversize", labelEn: "Oversize", supplementFcfa: 500 }],
  }
  const colors = [
    { id: "c2", hex: "#1F4E79", label: "Bleu lagune" },
    { id: "c1", hex: "#090909", label: "Noir profond" },
  ]
  const price = (amount: number) => new RegExp(formatFcfa(amount).replace(/\s/g, "\\s"))

  it("la Cabine mène à la fiche de la coupe essayée, avec son prix", () => {
    render(<HomeContent colors={colors} locale="fr" products={[product, oversize]} />)
    const cta = () => screen.getByRole("link", { name: "Choisir ma taille" })
    expect(cta().getAttribute("href")).toBe("/fr/produits/tee-oversize")
    expect(screen.getAllByText(price(12_500))).toHaveLength(2)

    fireEvent.click(screen.getByRole("button", { name: "Classique" }))
    expect(cta().getAttribute("href")).toBe("/fr/produits/tee")
    expect(screen.getAllByText(price(10_000))).toHaveLength(2)
  })

  it("une couleur choisie dans le Rayon teinte aussi la Cabine", () => {
    render(<HomeContent colors={colors} locale="fr" products={[product, oversize]} />)
    expect(screen.getByRole("img", { name: "Tee Oversize, Bleu lagune" })).toBeTruthy()
    const [, inShelf] = screen.getAllByRole("button", { name: "Noir profond" })
    if (!inShelf) throw new Error("couleurs absentes du Rayon")
    fireEvent.click(inShelf)
    expect(screen.getByRole("img", { name: "Tee Oversize, Noir profond" })).toBeTruthy()
  })

  it.each([
    ["fr", "Choisir par coupe", ["Col rond", "Col V", "Oversize", "Polo"], "Pas encore en vente"],
    ["en", "Shop by cut", ["Crew neck", "V-neck", "Oversize", "Polo"], "Not on sale yet"],
  ] as const)(
    "montre le Rayon des quatre coupes sans catalogue (%s)",
    (locale, title, cuts, soon) => {
      render(<HomeContent colors={[]} locale={locale} products={[]} />)
      const shelf = within(screen.getByRole("region", { name: title }))
      expect(shelf.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(cuts)
      // Ni prix inventé, ni lien vers une fiche qui n'existe pas.
      expect(shelf.getAllByText(soon)).toHaveLength(4)
      expect(shelf.queryAllByRole("link")).toHaveLength(0)
    },
  )

  it("montre dans le Rayon les produits publiés, avec leur fiche", () => {
    render(<HomeContent colors={colors} locale="fr" products={[product, oversize]} />)
    const shelf = within(screen.getByRole("region", { name: "Choisir par coupe" }))
    expect(shelf.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/fr/produits/tee",
      "/fr/produits/tee-oversize",
      "/fr/catalogue",
    ])
  })

  it("nomme par leur produit deux articles de même coupe", () => {
    const heavy = { ...product, id: "p3", slug: "tee-epais", name: "Tee Épais" }
    render(<HomeContent colors={[]} locale="fr" products={[product, heavy, oversize]} />)
    for (const name of ["Tee Classique", "Tee Épais", "Oversize"]) {
      expect(screen.getByRole("button", { name })).toBeTruthy()
    }
  })

  it("transmet la couleur choisie à la fiche produit", () => {
    render(<HomeContent colors={colors} locale="en" products={[product, oversize]} />)
    fireEvent.click(screen.getAllByRole("button", { name: "Noir profond" })[0] as HTMLElement)
    expect(screen.getByRole("link", { name: "Choose my size" }).getAttribute("href")).toBe(
      "/en/produits/tee-oversize?color=c1",
    )
    const shelf = within(screen.getByRole("region", { name: "Shop by cut" }))
    expect(shelf.getAllByRole("link")[0]?.getAttribute("href")).toBe("/en/produits/tee?color=c1")
  })

  it.each([
    ["c1", "Noir profond"],
    ["inconnue", "Bleu lagune"],
    [undefined, "Bleu lagune"],
  ])("la fiche ouverte avec la couleur %s montre %s", (initialColorId, label) => {
    render(
      <ProductPurchase
        colors={colors}
        initialColorId={initialColorId}
        locale="fr"
        product={product}
      />,
    )
    const pressed = () =>
      colors.filter((c) => {
        const el = screen.getByRole("button", { name: new RegExp(c.label) })
        return el.getAttribute("aria-pressed") === "true"
      })
    expect(pressed().map((c) => c.label)).toEqual([label])
    fireEvent.click(screen.getByRole("tab", { name: "Commande groupée" }))
    expect(pressed().map((c) => c.label)).toEqual([label])
  })

  it("reste utilisable en anglais sans produit ni couleur", () => {
    render(<HomeContent colors={[]} locale="en" products={[]} />)
    expect(screen.getByRole("link", { name: "Browse the catalog" })).toBeTruthy()
    expect(screen.getByRole("link", { name: /Creative studio/ }).getAttribute("href")).toBe(
      "/en/studio",
    )
    expect(screen.getByRole("link", { name: "Read the guides" }).getAttribute("href")).toBe(
      "/en/blog",
    )
  })
})

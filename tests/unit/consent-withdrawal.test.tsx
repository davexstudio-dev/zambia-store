// @vitest-environment jsdom
import { useQueryClient } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ConsentGate, ConsentPrompt, ConsentWithdraw } from "@/components/organisms/consent"
import { QueryProvider } from "@/components/templates/query-provider"
import { CONSENT_KEY, consentStorage, readConsent, setConsent } from "@/lib/consent"
import { useNetworkStore } from "@/lib/network-status"
import { orpc } from "@/lib/query/orpc"
import { downloadReceipt } from "@/lib/receipt"
import { rpc } from "@/lib/rpc-client"
import { useCartStore } from "@/stores/cart-store"
import { useOrderVaultStore } from "@/stores/order-vault-store"

vi.mock("@/lib/rpc-client", () => ({
  rpc: { health: { check: vi.fn(async () => ({})) }, colors: { listPublic: vi.fn() } },
}))

const deleteCache = vi.fn(async () => true)
const unregister = vi.fn(async () => true)

beforeEach(() => {
  window.localStorage.clear()
  // biome-ignore lint/suspicious/noDocumentCookie: resetting the test cookie jar
  document.cookie = `${CONSENT_KEY}=; path=/; max-age=0`
  useOrderVaultStore.setState({ entries: [] })
  useNetworkStore.setState({ online: true, lost: false })
  vi.stubGlobal("caches", {
    keys: async () => ["zambia-offline-v1", "autre"],
    delete: deleteCache,
  })
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { getRegistrations: async () => [{ unregister }] },
  })
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const KEPT = ["zambia-cart", "zambia-favorites", "zambia-audio-prefs", "zambia-query-cache"]

function fillDevice() {
  setConsent("granted")
  useOrderVaultStore.getState().saveOrder({ orderNumber: "ZB-1", trackingCode: "SECRET" })
  for (const key of KEPT) window.localStorage.setItem(key, "{}")
  // biome-ignore lint/suspicious/noDocumentCookie: what the language switch writes once consented
  document.cookie = "zambia-locale=en; path=/"
}

function expectForgotten() {
  for (const key of [...KEPT, "zambia-order-vault"]) {
    expect(window.localStorage.getItem(key), key).toBeNull()
  }
  expect(useOrderVaultStore.getState().entries).toEqual([])
  expect(useCartStore.getState().items).toEqual([])
  expect(document.cookie).not.toContain("zambia-locale")
  expect(deleteCache).toHaveBeenCalledWith("zambia-offline-v1")
  expect(deleteCache).not.toHaveBeenCalledWith("autre")
  expect(unregister).toHaveBeenCalled()
}

/** Puts a persistable answer in the query cache. */
function Fill() {
  const client = useQueryClient()
  return (
    <button
      onClick={() =>
        client.setQueryData(orpc.colors.listPublic.queryKey({ input: { locale: "fr" } }), [])
      }
      type="button"
    >
      remplir
    </button>
  )
}

describe("retrait du consentement", () => {
  it.each([
    ["fr", "Retirer mon consentement"],
    ["en", "Withdraw my consent"],
  ] as const)("propose un bouton en %s, seulement après acceptation", (locale, name) => {
    render(<ConsentWithdraw locale={locale} />)
    expect(screen.queryByRole("button", { name })).toBeNull()
    act(() => setConsent("granted"))
    fireEvent.click(screen.getByRole("button", { name }))
    expect(readConsent()).toBe("refused")
    expect(screen.queryByRole("button", { name })).toBeNull()
  })

  it("efface les données, les caches et le service worker", async () => {
    fillDevice()
    render(
      <QueryProvider>
        <ConsentWithdraw locale="fr" />
      </QueryProvider>,
    )
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Retirer mon consentement" }))
    })
    expectForgotten()
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe("refused")
  })

  it("se propage depuis un autre onglet", async () => {
    fillDevice()
    render(<QueryProvider>page</QueryProvider>)
    await act(async () => {
      window.localStorage.setItem(CONSENT_KEY, "refused")
      window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_KEY }))
    })
    expectForgotten()
  })

  it("annule l'écriture différée de la copie du catalogue", async () => {
    vi.useFakeTimers()
    setConsent("granted")
    render(
      <QueryProvider>
        <Fill />
      </QueryProvider>,
    )
    await act(() => vi.advanceTimersByTimeAsync(10))
    fireEvent.click(screen.getByRole("button", { name: "remplir" }))
    fireEvent.click(screen.getByRole("button", { name: "remplir" }))
    await act(async () => setConsent("refused"))
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(window.localStorage.getItem("zambia-query-cache")).toBeNull()
  })
})

describe("stockage bloqué", () => {
  it("ne lève jamais d'exception", () => {
    setConsent("granted")
    for (const method of ["getItem", "setItem", "removeItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new DOMException("blocked", "SecurityError")
      })
    }
    expect(consentStorage.getItem("zambia-cart")).toBeNull()
    expect(() => consentStorage.setItem("zambia-cart", "{}")).not.toThrow()
    expect(() => consentStorage.removeItem("zambia-cart")).not.toThrow()
  })
})

describe("reprise de connexion", () => {
  it("n'interroge pas le serveur quand le navigateur est hors ligne", async () => {
    vi.useFakeTimers()
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false)
    render(<QueryProvider>page</QueryProvider>)
    act(() => useNetworkStore.setState({ online: false, lost: true }))
    await act(() => vi.advanceTimersByTimeAsync(30_000))
    expect(rpc.health.check).not.toHaveBeenCalled()

    online.mockReturnValue(true)
    act(() => useNetworkStore.setState({ online: true, lost: true }))
    await act(() => vi.advanceTimersByTimeAsync(10_000))
    expect(rpc.health.check).toHaveBeenCalledTimes(1)
  })
})

describe("textes du verrou", () => {
  it("renvoie vers le catalogue dans la langue", () => {
    render(<ConsentPrompt locale="en" />)
    expect(screen.getByRole("link", { name: "See the catalogue" }).getAttribute("href")).toBe(
      "/en/catalogue",
    )
  })

  it("annonce le chargement avant que la réponse soit connue", () => {
    const html = renderToString(
      <ConsentGate locale="fr" title="Panier">
        contenu
      </ConsentGate>,
    )
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain("Chargement…")
  })
})

describe("reçu", () => {
  it("laisse au navigateur le temps de lancer le téléchargement avant de libérer l'URL", async () => {
    vi.useFakeTimers()
    const revoke = vi.fn()
    URL.createObjectURL = () => "blob:recu"
    URL.revokeObjectURL = revoke
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
    vi.stubGlobal("fetch", async () => new Response("%PDF-"))
    expect(await downloadReceipt("fr", { orderNumber: "ZB-1", trackingCode: "S" })).toBe(true)
    expect(revoke).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(5_000)
    expect(revoke).toHaveBeenCalledWith("blob:recu")
  })
})

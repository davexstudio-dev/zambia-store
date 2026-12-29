// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { NetworkBadge } from "@/components/molecules/network-badge"
import { ConsentBanner, ConsentGate } from "@/components/organisms/consent"
import { CONSENT_KEY } from "@/lib/consent"
import { useNetworkStore } from "@/lib/network-status"

beforeEach(() => {
  window.localStorage.clear()
  // biome-ignore lint/suspicious/noDocumentCookie: resetting the test cookie jar
  document.cookie = `${CONSENT_KEY}=; path=/; max-age=0`
  useNetworkStore.setState({ online: true, lost: false })
})
afterEach(cleanup)

describe("bandeau de consentement", () => {
  it("garde la fonction verrouillée jusqu'à l'acceptation, en FR", () => {
    render(
      <>
        <ConsentBanner locale="fr" />
        <ConsentGate locale="fr" title="Panier">
          <p>contenu du panier</p>
        </ConsentGate>
      </>,
    )
    expect(screen.queryByText("contenu du panier")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Seulement le catalogue" }))
    expect(screen.queryByRole("region", { name: "Consentement" })).toBeNull()
    expect(screen.queryByText("contenu du panier")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Accepter" }))
    expect(screen.getByText("contenu du panier")).toBeTruthy()
  })

  it("s'affiche en anglais", () => {
    render(<ConsentBanner locale="en" />)
    expect(screen.getByRole("button", { name: "Accept" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Catalogue only" })).toBeTruthy()
  })
})

describe("badge réseau", () => {
  it("reste vide en ligne et nomme chaque panne en FR et EN", () => {
    const view = render(<NetworkBadge locale="fr" />)
    expect(screen.getByRole("status").textContent).toBe("")
    useNetworkStore.setState({ online: false })
    view.rerender(<NetworkBadge locale="fr" />)
    expect(screen.getByRole("status").textContent).toBe("Hors ligne")
    useNetworkStore.setState({ online: true, lost: true })
    view.rerender(<NetworkBadge locale="en" />)
    expect(screen.getByRole("status").textContent).toBe("Connection lost")
  })
})

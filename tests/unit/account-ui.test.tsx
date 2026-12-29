// @vitest-environment jsdom

import { useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ActionButton, type ActionButtonStatus } from "@/components/molecules/action-button"
import { PaymentInstructions } from "@/components/molecules/payment-instructions"
import { AdminLoginForm } from "@/components/organisms/admin-login-form"
import { LoginModal } from "@/components/organisms/login-modal"
import { StudioSimulatedPanel } from "@/components/organisms/studio-simulated-panel"
import { resolvePaymentMethods } from "@/modules/orders/domain"
import { useFavoritesStore } from "@/stores/favorites-store"
import { cleanup, fireEvent, render, screen, waitFor } from "./render"

const { router } = vi.hoisted(() => ({ router: { push: vi.fn(), refresh: vi.fn() } }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))

beforeEach(() => {
  window.localStorage.setItem("zambia-consent", "granted")
  vi.clearAllMocks()
  useFavoritesStore.setState({ designs: [] })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function reply(status: number, json: unknown = null) {
  const call = vi.fn().mockResolvedValue(new Response(JSON.stringify({ json }), { status }))
  vi.stubGlobal("fetch", call)
  return call
}

describe("connexion administrateur", () => {
  function submit() {
    fireEvent.change(screen.getByLabelText("Adresse e-mail"), { target: { value: "a@b.ci" } })
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "secret" } })
    const form = screen.getByLabelText("Mot de passe").closest("form") as HTMLFormElement
    fireEvent.submit(form)
    return form
  }

  it("n'envoie qu'une requête, même si le formulaire est renvoyé après le succès", async () => {
    const call = reply(200)
    render(<AdminLoginForm />)
    const form = submit()
    fireEvent.submit(form)
    await screen.findByText("Connecté")
    fireEvent.submit(form)
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/admin"))
    expect(call).toHaveBeenCalledTimes(1)
    expect(router.push).toHaveBeenCalledTimes(1)
  })

  it("annonce un refus et permet de réessayer", async () => {
    const call = reply(401, { code: "UNAUTHORIZED" })
    render(<AdminLoginForm />)
    const form = submit()
    expect(await screen.findByRole("alert")).toBeTruthy()
    expect(router.push).not.toHaveBeenCalled()
    fireEvent.submit(form)
    await waitFor(() => expect(call).toHaveBeenCalledTimes(2))
  })
})

function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Ouvrir
      </button>
      <LoginModal demoMode onOpenChange={setOpen} open={open} />
    </>
  )
}

describe("modal de connexion", () => {
  it("place le focus dans le formulaire, puis le rend au bouton d'ouverture", async () => {
    render(<Demo />)
    const opener = screen.getByRole("button", { name: "Ouvrir" })
    opener.focus()
    fireEvent.click(opener)
    const dialog = await screen.findByRole("dialog", { name: "Connexion administrateur" })
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByLabelText("Adresse e-mail")),
    )
    fireEvent.keyDown(dialog, { key: "Escape" })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })
})

describe("ActionButton", () => {
  const button = (status: ActionButtonStatus, onClick = () => {}) => (
    <ActionButton
      errorLabel="Réessayer"
      idleLabel="Envoyer"
      loadingLabel="Envoi…"
      onClick={onClick}
      status={status}
      successLabel="Envoyée"
    />
  )

  it.each([
    ["idle", "Envoyer"],
    ["loading", "Envoi…"],
    ["success", "Envoyée"],
    ["error", "Réessayer"],
  ] as const)("à l'état %s, se nomme « %s »", (status, name) => {
    render(button(status))
    expect(screen.getByRole("button", { name })).toBeTruthy()
  })

  it("est occupé et inactif seulement pendant le chargement", () => {
    const onClick = vi.fn()
    const { rerender } = render(button("loading", onClick))
    const element = screen.getByRole("button")
    expect(element.getAttribute("aria-busy")).toBe("true")
    fireEvent.click(element)
    expect(onClick).not.toHaveBeenCalled()
    rerender(button("error", onClick))
    expect(element.getAttribute("aria-busy")).toBeNull()
    fireEvent.click(element)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe("Studio", () => {
  it("met à jour l'aperçu selon le motif, la coupe et la couleur", () => {
    render(<StudioSimulatedPanel locale="fr" />)
    for (const name of ["Cercles", "Col V", "Blanc"]) {
      fireEvent.click(screen.getByRole("button", { name }))
      expect(screen.getByRole("button", { name }).getAttribute("aria-pressed")).toBe("true")
    }
    expect(screen.getByRole("img", { name: /Col V, Blanc, Cercles/ })).toBeTruthy()
  })

  it("ajoute un motif aux favoris, puis le retire", () => {
    render(<StudioSimulatedPanel locale="en" />)
    fireEvent.click(screen.getByRole("button", { name: "Add to favourites" }))
    expect(useFavoritesStore.getState().designs).toHaveLength(1)
    fireEvent.click(screen.getByRole("button", { name: /^Remove [A-Z0-9]+, / }))
    expect(screen.getByText(/No favourite yet/)).toBeTruthy()
  })

  it("refuse un fichier qui n'est pas une image", () => {
    render(<StudioSimulatedPanel locale="fr" />)
    fireEvent.change(screen.getByLabelText("Photo à animer"), {
      target: { files: [new File(["x"], "a.pdf", { type: "application/pdf" })] },
    })
    expect(screen.getByRole("alert").textContent).toMatch(/PNG, JPEG ou WebP/)
  })
})

describe("instructions de paiement", () => {
  it("annonce la copie dans le nom du bouton", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
    render(
      <PaymentInstructions
        locale="fr"
        methods={resolvePaymentMethods({})}
        orderNumber="ZB-2026-0001"
        totalFcfa={10_000}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Copier : Numéro Wave" }))
    expect(await screen.findByRole("button", { name: "Copié ! : Numéro Wave" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Copier : IBAN" })).toBeTruthy()
  })
})

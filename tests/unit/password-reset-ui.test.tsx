// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { AdminLoginForm } from "@/components/organisms/admin-login-form"
import { LoginModal } from "@/components/organisms/login-modal"
import { ResetPasswordForm } from "@/components/organisms/reset-password-form"
import { rpc } from "@/lib/rpc-client"

import { cleanup, fireEvent, render, screen, waitFor } from "./render"

const { router } = vi.hoisted(() => ({ router: { push: vi.fn(), replace: vi.fn() } }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("@/lib/rpc-client", () => ({
  rpc: { auth: { login: vi.fn(), requestPasswordReset: vi.fn(), resetPassword: vi.fn() } },
}))

const FORGOT = "Mot de passe oublié ?"
const NEUTRAL = /Si un compte administrateur correspond/

beforeEach(() => {
  vi.clearAllMocks()
  window.history.replaceState(null, "", "/")
})
afterEach(cleanup)

describe("mot de passe oublié", () => {
  it.each([
    ["la page de connexion", <AdminLoginForm key="page" />],
    ["le modal de connexion", <LoginModal key="modal" onOpenChange={() => {}} open />],
  ])("depuis %s, envoie la demande et affiche un message neutre", async (_where, ui) => {
    vi.mocked(rpc.auth.requestPasswordReset).mockResolvedValue({ ok: true })
    render(ui)
    fireEvent.click(await screen.findByRole("button", { name: FORGOT }))
    const email = screen.getByLabelText("Adresse e-mail")
    await waitFor(() => expect(document.activeElement).toBe(email))
    fireEvent.change(email, { target: { value: "a@b.ci" } })
    fireEvent.click(screen.getByRole("button", { name: "Envoyer le lien" }))
    expect((await screen.findByRole("status")).textContent).toMatch(NEUTRAL)
    expect(rpc.auth.requestPasswordReset).toHaveBeenCalledTimes(1)
  })
})

describe("réinitialisation", () => {
  const open = (hash: string) => {
    window.history.replaceState(null, "", `/admin/reinitialiser-mot-de-passe${hash}`)
    render(<ResetPasswordForm />)
  }
  const fill = (password: string, confirmation: string) => {
    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: password },
    })
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: confirmation },
    })
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer le mot de passe" }))
  }

  it("annonce un lien invalide quand l'adresse ne porte aucun jeton", async () => {
    open("#error=access_denied&error_code=otp_expired")
    expect((await screen.findByRole("alert")).textContent).toMatch(/invalide ou expiré/)
    expect(window.location.hash).toBe("")
  })

  it("retire le jeton de l'adresse, vérifie la saisie puis revient à la connexion", async () => {
    vi.mocked(rpc.auth.resetPassword).mockResolvedValue({ ok: true })
    open("#access_token=jeton&refresh_token=autre&type=recovery")
    await screen.findByLabelText("Nouveau mot de passe")
    expect(window.location.hash).toBe("")

    fill("court", "court")
    expect((await screen.findByRole("alert")).textContent).toMatch(/Entre 12 et 72/)
    fill("un-mot-de-passe-long", "un-autre-mot-de-passe")
    expect((await screen.findByRole("alert")).textContent).toMatch(/ne correspondent pas/)
    expect(rpc.auth.resetPassword).not.toHaveBeenCalled()

    fill("un-mot-de-passe-long", "un-mot-de-passe-long")
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/admin/login#mot-de-passe-modifie"),
    )
  })
})

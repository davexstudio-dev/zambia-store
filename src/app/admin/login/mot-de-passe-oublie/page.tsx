"use client"

import Link from "next/link"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle")

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus("loading")
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/admin/login/reinitialiser`,
      })
      setStatus(error ? "error" : "sent")
    } catch {
      setStatus("error")
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
      <h1 className="text-3xl font-bold">Mot de passe oublié</h1>
      {status === "sent" ? (
        <p role="status">
          Si un compte correspond à cette adresse, un lien de réinitialisation lui a été envoyé.
          Consultez aussi vos courriers indésirables.
        </p>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <label className="font-semibold" htmlFor="recovery-email">
            Adresse e-mail
          </label>
          <input
            autoComplete="email"
            className="t-input"
            id="recovery-email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
          {status === "error" && (
            <p role="alert">Impossible d’envoyer la demande. Réessayez plus tard.</p>
          )}
          <button
            className="min-h-11 bg-foreground px-4 py-2 font-semibold text-background"
            disabled={status === "loading"}
            type="submit"
          >
            {status === "loading" ? "Envoi…" : "Envoyer le lien"}
          </button>
        </form>
      )}
      <Link className="underline" href="/admin/login">
        Retour à la connexion
      </Link>
    </main>
  )
}

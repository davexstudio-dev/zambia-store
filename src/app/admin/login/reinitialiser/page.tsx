"use client"

import Link from "next/link"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle")
  const [message, setMessage] = useState("")

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password !== confirmation) {
      setMessage("Les mots de passe ne correspondent pas.")
      setStatus("error")
      return
    }
    setStatus("loading")
    try {
      const url = new URL(window.location.href)
      const tokenHash = url.searchParams.get("token_hash")
      const code = url.searchParams.get("code")
      const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""))
      const accessToken = hashParams.get("access_token")
      const refreshToken = hashParams.get("refresh_token")

      const client = createClient()
      const { data: sessionData } = await client.auth.getSession()

      if (!sessionData.session) {
        if (code) {
          const { error: exchangeError } = await client.auth.exchangeCodeForSession(code)
          if (exchangeError) throw exchangeError
        } else if (tokenHash) {
          const { error: verificationError } = await client.auth.verifyOtp({
            token_hash: tokenHash,
            type: "recovery",
          })
          if (verificationError) throw verificationError
        } else if (accessToken && refreshToken) {
          const { error: sessionError } = await client.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          if (sessionError) throw sessionError
        } else {
          throw new Error("missing token")
        }
      }

      window.history.replaceState(null, "", window.location.pathname)
      const { error } = await client.auth.updateUser({ password })
      if (error) throw error
      await client.auth.signOut()
      setStatus("done")
    } catch {
      setMessage(
        "Le lien est invalide ou a expiré, ou le mot de passe a été refusé. Demandez un nouveau lien et réessayez.",
      )
      setStatus("error")
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
      <h1 className="text-3xl font-bold">Nouveau mot de passe</h1>
      {status === "done" ? (
        <p role="status">Votre mot de passe a été modifié. Vous pouvez vous connecter.</p>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <label className="font-semibold" htmlFor="new-password">
            Nouveau mot de passe
          </label>
          <input
            autoComplete="new-password"
            className="t-input"
            id="new-password"
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <label className="font-semibold" htmlFor="confirm-password">
            Confirmer le mot de passe
          </label>
          <input
            autoComplete="new-password"
            className="t-input"
            id="confirm-password"
            minLength={8}
            onChange={(event) => setConfirmation(event.target.value)}
            required
            type="password"
            value={confirmation}
          />
          {status === "error" && <p role="alert">{message}</p>}
          <button
            className="min-h-11 bg-foreground px-4 py-2 font-semibold text-background"
            disabled={status === "loading"}
            type="submit"
          >
            {status === "loading" ? "Enregistrement…" : "Modifier le mot de passe"}
          </button>
        </form>
      )}
      <Link className="underline" href="/admin/login">
        Retour à la connexion
      </Link>
      {status === "error" && (
        <Link className="underline" href="/admin/login/mot-de-passe-oublie">
          Demander un nouveau lien
        </Link>
      )}
    </main>
  )
}

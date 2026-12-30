"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { ActionButton } from "@/components/molecules/action-button"
import { FormField } from "@/components/molecules/form-field"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { readErrorCode } from "@/lib/orpc-errors"
import { orpc } from "@/lib/query/orpc"
import {
  PASSWORD_CHANGED_HASH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/modules/auth/domain"

type Tokens = { accessToken: string; refreshToken: string }

/** Jetons du fragment de l'adresse : il ne part ni au serveur ni dans les journaux. */
function readTokens(hash: string): Tokens | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""))
  const accessToken = params.get("access_token")
  const refreshToken = params.get("refresh_token")
  return params.get("type") === "recovery" && accessToken && refreshToken
    ? { accessToken, refreshToken }
    : null
}

export function ResetPasswordForm() {
  const dict = getDictionary("fr").auth
  const router = useRouter()
  const queryClient = useQueryClient()
  const reset = useMutation(orpc.auth.resetPassword.mutationOptions())
  const [tokens, setTokens] = useState<Tokens | null | undefined>(undefined)
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [errors, setErrors] = useState<{ password?: string; confirmation?: string }>({})
  const read = useRef(false)

  useEffect(() => {
    // Une seule lecture : le fragment est retiré aussitôt de la barre d'adresse.
    if (read.current) return
    read.current = true
    setTokens(readTokens(window.location.hash))
    window.history.replaceState(null, "", window.location.pathname)
  }, [])

  const code = readErrorCode(reset.error)
  const linkRefused = tokens === null || code === "UNAUTHORIZED"
  const formError = !reset.isError
    ? null
    : code === "CONFLICT"
      ? dict.passwordRefused
      : code === "RATE_LIMITED"
        ? dict.rateLimited
        : dict.requestFailed

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!tokens || reset.isPending || reset.isSuccess) return
    const next: typeof errors = {}
    if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
      next.password = dict.passwordLength
    } else if (password !== confirmation) {
      next.confirmation = dict.passwordMismatch
    }
    setErrors(next)
    if (next.password || next.confirmation) return
    try {
      await reset.mutateAsync({ ...tokens, password })
      queryClient.clear()
      router.replace(`/admin/login${PASSWORD_CHANGED_HASH}`)
    } catch {
      // Le message vient de l'état de la mutation.
    }
  }

  return (
    <section className="w-full max-w-sm space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-balance">{dict.newPasswordTitle}</h1>
      </header>
      {linkRefused ? (
        <div className="space-y-5">
          <p
            className="border border-destructive px-3 py-2.5 text-sm font-medium text-destructive"
            role="alert"
          >
            {dict.invalidLink}
          </p>
          <Link
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            href="/admin/login"
          >
            {dict.backToSignIn}
          </Link>
        </div>
      ) : tokens ? (
        <form className="flex flex-col gap-5" noValidate onSubmit={submit}>
          <FormField
            autoComplete="new-password"
            error={errors.password}
            hint={dict.passwordLength}
            id="reset-password"
            label={dict.newPasswordLabel}
            name="password"
            onValueChange={setPassword}
            required
            type="password"
            value={password}
          />
          <FormField
            autoComplete="new-password"
            error={errors.confirmation}
            id="reset-password-confirmation"
            label={dict.confirmPasswordLabel}
            name="confirmation"
            onValueChange={setConfirmation}
            required
            type="password"
            value={confirmation}
          />
          {formError && (
            <p
              className="border border-destructive px-3 py-2.5 text-sm font-medium text-destructive"
              role="alert"
            >
              {formError}
            </p>
          )}
          <ActionButton
            className="w-full"
            errorLabel={dict.retry}
            idleLabel={dict.savePassword}
            loadingLabel={dict.sending}
            size="touch"
            status={
              reset.isPending
                ? "loading"
                : reset.isSuccess
                  ? "success"
                  : reset.isError
                    ? "error"
                    : "idle"
            }
            successLabel={dict.passwordChanged}
            type="submit"
          />
        </form>
      ) : null}
    </section>
  )
}

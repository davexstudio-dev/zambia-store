"use client"

import { ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { ActionButton, type ActionButtonStatus } from "@/components/molecules/action-button"
import { FormField } from "@/components/molecules/form-field"
import { ForgotPasswordForm } from "@/components/organisms/forgot-password-form"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { readBadRequestFieldMap, readErrorCode } from "@/lib/orpc-errors"
import { orpc } from "@/lib/query/orpc"
import { cn } from "@/lib/utils"
import { PASSWORD_CHANGED_HASH } from "@/modules/auth/domain"

export type AdminLoginFormProps = {
  /** Si true, n'affiche ni titre ni introduction (utile dans un modal). */
  embedded?: boolean
  /** Mode démonstration (prototype / design system) : simule les réponses sans appeler l'API. */
  demoMode?: boolean
  /** Callback exécuté après une connexion réussie (à la place de la redirection immédiate). */
  onSuccess?: () => void
  /** Préfixe unique pour les id HTML si plusieurs formulaires coexistent. */
  idPrefix?: string
}

function replayShake(el: HTMLElement | null) {
  if (!el) return
  el.classList.remove("is-shaking")
  void el.offsetWidth
  el.classList.add("is-shaking")
  window.setTimeout(() => el.classList.remove("is-shaking"), 320)
}

export function AdminLoginForm({
  embedded = false,
  demoMode = false,
  onSuccess,
  idPrefix = "admin",
}: AdminLoginFormProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const login = useMutation(orpc.auth.login.mutationOptions())
  const dict = getDictionary("fr").auth
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitStatus, setSubmitStatus] = useState<ActionButtonStatus>("idle")

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [forgot, setForgot] = useState(false)
  const [changed, setChanged] = useState(false)
  const returning = useRef(false)

  useEffect(() => {
    if (window.location.hash === PASSWORD_CHANGED_HASH) setChanged(true)
  }, [])

  // Au retour du formulaire d'oubli, le focus ne se perd pas.
  useEffect(() => {
    if (!forgot && returning.current) emailRef.current?.focus()
    returning.current = forgot
  }, [forgot])

  const emailId = `${idPrefix}-email`
  const passwordId = `${idPrefix}-password`

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Après le succès, le bouton reste visible le temps de la redirection.
    if (submitStatus === "loading" || submitStatus === "success") return
    setSubmitStatus("loading")
    setErrorMessage(null)
    setFieldErrors({})

    if (demoMode) {
      await new Promise((resolve) => window.setTimeout(resolve, 650))
      if (!email.includes("@")) {
        setFieldErrors({ email: "Saisissez une adresse e-mail valide." })
        setSubmitStatus("error")
        replayShake(emailRef.current)
        return
      }
      if (password.length < 4) {
        setFieldErrors({ password: "Le mot de passe doit contenir au moins 4 caractères." })
        setSubmitStatus("error")
        replayShake(passwordRef.current)
        return
      }
      setSubmitStatus("success")
      window.setTimeout(() => {
        onSuccess?.()
      }, 650)
      return
    }

    try {
      await login.mutateAsync({ email, password })
      // Nothing read before signing in stays cached.
      queryClient.clear()
      setSubmitStatus("success")
      window.setTimeout(() => {
        if (onSuccess) {
          onSuccess()
        } else {
          router.push("/admin")
          router.refresh()
        }
      }, 420)
    } catch (failure) {
      if (readErrorCode(failure) === "RATE_LIMITED") {
        setErrorMessage(dict.rateLimited)
        setSubmitStatus("error")
        replayShake(emailRef.current)
        replayShake(passwordRef.current)
        return
      }

      const mapped = readBadRequestFieldMap(failure)
      if (Object.keys(mapped).length > 0) {
        setFieldErrors(mapped)
        setSubmitStatus("error")
        if (mapped.email) replayShake(emailRef.current)
        if (mapped.password) replayShake(passwordRef.current)
        return
      }

      setErrorMessage(dict.invalidCredentials)
      setSubmitStatus("error")
      replayShake(passwordRef.current)
    }
  }

  function clearErrorOnInput(field: "email" | "password") {
    if (submitStatus === "error") setSubmitStatus("idle")
    if (errorMessage) setErrorMessage(null)
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const formContent = (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
      <FormField
        autoComplete="email"
        controlClassName={cn("t-input", fieldErrors.email && "is-error")}
        error={fieldErrors.email}
        id={emailId}
        inputMode="email"
        label={dict.emailLabel}
        name="email"
        onValueChange={(value) => {
          setEmail(value)
          clearErrorOnInput("email")
        }}
        placeholder="admin@zambia-store.ci"
        ref={emailRef}
        required
        type="email"
        value={email}
      />
      <FormField
        autoComplete="current-password"
        controlClassName={cn("t-input", fieldErrors.password && "is-error")}
        error={fieldErrors.password}
        id={passwordId}
        label={dict.passwordLabel}
        name="password"
        onValueChange={(value) => {
          setPassword(value)
          clearErrorOnInput("password")
        }}
        placeholder="••••••••"
        ref={passwordRef}
        required
        trailing={
          <Button
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            aria-pressed={showPassword}
            className="size-11"
            onClick={() => setShowPassword((prev) => !prev)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <span className="t-icon-swap size-5" data-state={showPassword ? "b" : "a"}>
              <span className="t-icon" data-icon="a">
                <HugeiconsIcon
                  aria-hidden="true"
                  className="size-5"
                  icon={ViewIcon}
                  strokeWidth={2}
                />
              </span>
              <span className="t-icon" data-icon="b">
                <HugeiconsIcon
                  aria-hidden="true"
                  className="size-5"
                  icon={ViewOffIcon}
                  strokeWidth={2}
                />
              </span>
            </span>
          </Button>
        }
        type={showPassword ? "text" : "password"}
        value={password}
      />

      <Link
        className="self-end text-sm font-semibold underline underline-offset-4"
        href="/admin/login/mot-de-passe-oublie"
      >
        Mot de passe oublié ?
      </Link>

      {errorMessage && (
        <p
          className="border border-destructive px-3 py-2.5 text-sm font-medium text-destructive"
          role="alert"
        >
          {errorMessage}
        </p>
      )}

      <ActionButton
        className="w-full"
        errorLabel="Réessayer"
        idleLabel={dict.submit}
        loadingLabel={dict.submitting}
        size="touch"
        status={submitStatus}
        successLabel="Connecté"
        type="submit"
      />
    </form>
  )

  const content = forgot ? (
    <ForgotPasswordForm
      demoMode={demoMode}
      idPrefix={idPrefix}
      initialEmail={email}
      onBack={() => setForgot(false)}
    />
  ) : (
    <>
      {changed && (
        <p className="mb-5 border border-foreground px-3 py-2.5 text-sm font-medium" role="status">
          {dict.passwordChanged}
        </p>
      )}
      {formContent}
    </>
  )

  if (embedded) {
    return content
  }

  return (
    <section className="w-full max-w-sm space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-balance">
          {forgot ? dict.forgotTitle : dict.title}
        </h1>
        {!forgot && <p className="text-base">{dict.subtitle}</p>}
      </header>
      {content}
    </section>
  )
}

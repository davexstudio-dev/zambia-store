"use client"

import { ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { ActionButton, type ActionButtonStatus } from "@/components/molecules/action-button"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { readBadRequestFieldMap } from "@/lib/orpc-errors"
import { cn } from "@/lib/utils"

export type AdminLoginFormProps = {
  /** Si true, n'affiche pas de Card externe (utile dans un modal). */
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
  const dict = getDictionary("fr").auth
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitStatus, setSubmitStatus] = useState<ActionButtonStatus>("idle")

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const emailId = `${idPrefix}-email`
  const passwordId = `${idPrefix}-password`

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
      const response = await fetch("/rpc/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: { email, password } }),
      })

      if (response.ok) {
        setSubmitStatus("success")
        window.setTimeout(() => {
          if (onSuccess) {
            onSuccess()
          } else {
            router.push("/admin")
            router.refresh()
          }
        }, 420)
        return
      }

      const body = (await response.json().catch(() => null)) as {
        json?: { code?: string }
      } | null

      if (response.status === 429 || body?.json?.code === "RATE_LIMITED") {
        setErrorMessage(dict.rateLimited)
        setSubmitStatus("error")
        replayShake(emailRef.current)
        replayShake(passwordRef.current)
        return
      }

      const mapped = readBadRequestFieldMap(body?.json)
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
    } catch {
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
    <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <div className={cn("t-input-wrap flex flex-col gap-1.5", fieldErrors.email && "is-error")}>
        <Label htmlFor={emailId}>{dict.emailLabel}</Label>
        <Input
          autoComplete="email"
          aria-invalid={Boolean(fieldErrors.email)}
          className={cn(
            "t-input min-h-11 text-base md:text-base",
            fieldErrors.email && "is-error border-destructive",
          )}
          id={emailId}
          inputMode="email"
          name="email"
          onChange={(e) => {
            setEmail(e.target.value)
            clearErrorOnInput("email")
          }}
          placeholder="admin@zambia-store.ci"
          ref={emailRef}
          required
          type="email"
          value={email}
        />
        {fieldErrors.email && (
          <p className="t-error-msg text-xs text-destructive" role="alert">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div className={cn("t-input-wrap flex flex-col gap-1.5", fieldErrors.password && "is-error")}>
        <Label htmlFor={passwordId}>{dict.passwordLabel}</Label>
        <div className="relative flex items-center">
          <Input
            autoComplete="current-password"
            aria-invalid={Boolean(fieldErrors.password)}
            className={cn(
              "t-input min-h-11 pr-12 text-base md:text-base",
              fieldErrors.password && "is-error border-destructive",
            )}
            id={passwordId}
            name="password"
            onChange={(e) => {
              setPassword(e.target.value)
              clearErrorOnInput("password")
            }}
            placeholder="••••••••"
            ref={passwordRef}
            required
            type={showPassword ? "text" : "password"}
            value={password}
          />
          <Button
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            aria-pressed={showPassword}
            className="absolute right-0 min-h-11 min-w-11 text-muted-foreground hover:bg-transparent hover:text-foreground"
            onClick={() => setShowPassword((prev) => !prev)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <span className="t-icon-swap size-4" data-state={showPassword ? "b" : "a"}>
              <span className="t-icon" data-icon="a">
                <HugeiconsIcon
                  aria-hidden="true"
                  className="size-4"
                  icon={ViewIcon}
                  strokeWidth={2}
                />
              </span>
              <span className="t-icon" data-icon="b">
                <HugeiconsIcon
                  aria-hidden="true"
                  className="size-4"
                  icon={ViewOffIcon}
                  strokeWidth={2}
                />
              </span>
            </span>
          </Button>
        </div>
        {fieldErrors.password && (
          <p className="t-error-msg text-xs text-destructive" role="alert">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {errorMessage && (
        <p
          className="border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {errorMessage}
        </p>
      )}

      <ActionButton
        className="min-h-11 w-full text-sm font-semibold"
        errorLabel="Réessayer"
        idleLabel={dict.submit}
        loadingLabel={dict.submitting}
        status={submitStatus}
        successLabel="Connecté"
        type="submit"
      />
    </form>
  )

  if (embedded) {
    return formContent
  }

  return (
    <Card className="w-full max-w-md border-border">
      <CardHeader>
        <CardTitle className="text-xl font-bold">
          <h1>{dict.title}</h1>
        </CardTitle>
        <CardDescription>{dict.subtitle}</CardDescription>
      </CardHeader>
      <CardContent>{formContent}</CardContent>
    </Card>
  )
}

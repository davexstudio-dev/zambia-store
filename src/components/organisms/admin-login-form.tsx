"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { readBadRequestFieldMap } from "@/lib/orpc-errors"

export function AdminLoginForm() {
  const router = useRouter()
  const dict = getDictionary("fr").auth
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage(null)
    setFieldErrors({})

    try {
      const response = await fetch("/rpc/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: { email, password } }),
      })

      if (response.ok) {
        router.push("/admin")
        router.refresh()
        return
      }

      const body = (await response.json().catch(() => null)) as {
        json?: { code?: string }
      } | null

      if (response.status === 429 || body?.json?.code === "RATE_LIMITED") {
        setErrorMessage(dict.rateLimited)
        return
      }

      const mapped = readBadRequestFieldMap(body?.json)
      if (Object.keys(mapped).length > 0) {
        setFieldErrors(mapped)
        return
      }

      setErrorMessage(dict.invalidCredentials)
    } catch {
      setErrorMessage(dict.invalidCredentials)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl font-bold">
          <h1>{dict.title}</h1>
        </CardTitle>
        <CardDescription>{dict.subtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-email">{dict.emailLabel}</Label>
            <Input
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
              className="min-h-11 text-base"
              id="admin-email"
              inputMode="email"
              name="email"
              onChange={(e) => setEmail(e.target.value)}
              required
              type="email"
              value={email}
            />
            {fieldErrors.email && (
              <p className="text-xs text-destructive" role="alert">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-password">{dict.passwordLabel}</Label>
            <Input
              autoComplete="current-password"
              aria-invalid={Boolean(fieldErrors.password)}
              className="min-h-11 text-base"
              id="admin-password"
              name="password"
              onChange={(e) => setPassword(e.target.value)}
              required
              type="password"
              value={password}
            />
            {fieldErrors.password && (
              <p className="text-xs text-destructive" role="alert">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {errorMessage && (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage}
            </p>
          )}

          <Button className="min-h-11 w-full" disabled={submitting} type="submit">
            {submitting ? dict.submitting : dict.submit}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

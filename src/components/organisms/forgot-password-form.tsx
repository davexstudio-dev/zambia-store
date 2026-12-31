"use client"

import { useMutation } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { ActionButton } from "@/components/molecules/action-button"
import { FormField } from "@/components/molecules/form-field"
import { getDictionary } from "@/lib/i18n/dictionaries"
import { readBadRequestFieldMap, readErrorCode } from "@/lib/orpc-errors"
import { orpc } from "@/lib/query/orpc"

export type ForgotPasswordFormProps = {
  idPrefix: string
  initialEmail?: string
  demoMode?: boolean
  onBack: () => void
}

/** Demande de lien : la confirmation ne dit jamais si le compte existe. */
export function ForgotPasswordForm({
  idPrefix,
  initialEmail = "",
  demoMode = false,
  onBack,
}: ForgotPasswordFormProps) {
  const dict = getDictionary("fr").auth
  const request = useMutation(orpc.auth.requestPasswordReset.mutationOptions())
  const [email, setEmail] = useState(initialEmail)
  const [sent, setSent] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const sentRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (sent) sentRef.current?.focus()
    else emailRef.current?.focus()
  }, [sent])

  const fieldError = readBadRequestFieldMap(request.error).email
  const formError =
    request.isError && !fieldError
      ? readErrorCode(request.error) === "RATE_LIMITED"
        ? dict.rateLimited
        : dict.requestFailed
      : null

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (request.isPending) return
    if (demoMode) return setSent(true)
    try {
      await request.mutateAsync({ email })
      setSent(true)
    } catch {
      // Le message vient de l'état de la mutation.
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {sent ? (
        <p
          className="border border-foreground px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          ref={sentRef}
          role="status"
          tabIndex={-1}
        >
          {dict.resetSent}
        </p>
      ) : (
        <form className="flex flex-col gap-5" noValidate onSubmit={submit}>
          <p className="text-base">{dict.forgotHint}</p>
          <FormField
            autoComplete="email"
            error={fieldError ? dict.invalidEmail : null}
            id={`${idPrefix}-forgot-email`}
            inputMode="email"
            label={dict.emailLabel}
            name="email"
            onValueChange={(value) => {
              setEmail(value)
              request.reset()
            }}
            ref={emailRef}
            required
            type="email"
            value={email}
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
            idleLabel={dict.sendLink}
            loadingLabel={dict.sending}
            size="touch"
            status={request.isPending ? "loading" : request.isError ? "error" : "idle"}
            successLabel={dict.sendLink}
            type="submit"
          />
        </form>
      )}
      <Button className="min-h-11 w-fit px-0" onClick={onBack} type="button" variant="link">
        {dict.backToSignIn}
      </Button>
    </div>
  )
}

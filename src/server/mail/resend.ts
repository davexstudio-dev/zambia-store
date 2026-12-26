import type { MailMessage, MailPort } from "./types"

export type ResendMailConfig = {
  apiKey: string
  from: string
}

/** Adaptateur Resend (HTTP REST direct via fetch, aucune dépendance supplémentaire). */
export function createResendMailPort(config: ResendMailConfig): MailPort {
  return {
    async send(message: MailMessage): Promise<void> {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${config.apiKey}`,
          "content-type": "application/json",
          ...(message.idempotencyKey ? { "Idempotency-Key": message.idempotencyKey } : {}),
        },
        body: JSON.stringify({
          from: config.from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      })

      if (!response.ok) {
        const body = await response.text().catch(() => "")
        throw new Error(`Resend HTTP ${response.status}: ${body.slice(0, 120)}`)
      }
    },
  }
}

/** No provider configured: messages are journaled as not sent. */
export const unconfiguredMailPort: MailPort = {
  configured: false,
  async send() {
    throw new Error("Aucun fournisseur d'e-mail configuré.")
  },
}

export function resolveMailPort(
  env: Record<string, string | undefined> = process.env,
  fallback: MailPort,
): MailPort {
  const apiKey = env.RESEND_API_KEY
  const from = env.EMAIL_FROM
  if (apiKey && from) {
    return createResendMailPort({ apiKey, from })
  }
  return fallback
}

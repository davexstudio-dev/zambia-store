export type MailMessage = {
  to: string
  subject: string
  html: string
  text: string
  /** Lets the provider drop a duplicate when a send is retried. */
  idempotencyKey?: string
}

export interface MailPort {
  /** `false` when no provider is configured: nothing is sent, and the journal says so. */
  readonly configured?: boolean
  send(message: MailMessage): Promise<void>
}

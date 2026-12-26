export type MailMessage = {
  to: string
  subject: string
  html: string
  text: string
}

export interface MailPort {
  send(message: MailMessage): Promise<void>
}

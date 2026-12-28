import type { MailMessage, MailPort } from "./types"

export type MemoryMailPortOptions = {
  failWith?: Error | null
}

export type MemoryMailPort = MailPort & {
  readonly sent: readonly MailMessage[]
  setFailure(error: Error | null): void
  reset(): void
}

export function createMemoryMailPort(options: MemoryMailPortOptions = {}): MemoryMailPort {
  const messages: MailMessage[] = []
  let failure: Error | null = options.failWith ?? null

  return {
    get sent() {
      return messages
    },
    async send(message) {
      if (failure) {
        throw failure
      }
      messages.push({ ...message })
    },
    setFailure(error) {
      failure = error
    },
    reset() {
      messages.length = 0
      failure = null
    },
  }
}

const MAIL_GLOBAL_KEY = Symbol.for("zambia.memoryMail")

type GlobalWithMail = typeof globalThis & {
  [MAIL_GLOBAL_KEY]?: MemoryMailPort
}

export function getMemoryMailPort(): MemoryMailPort {
  const g = globalThis as GlobalWithMail
  if (!g[MAIL_GLOBAL_KEY]) {
    g[MAIL_GLOBAL_KEY] = createMemoryMailPort()
  }
  return g[MAIL_GLOBAL_KEY]
}

export function resetMemoryMailPort(): void {
  const g = globalThis as GlobalWithMail
  g[MAIL_GLOBAL_KEY]?.reset()
}

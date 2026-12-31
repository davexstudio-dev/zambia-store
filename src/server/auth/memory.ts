import { randomUUID } from "node:crypto"

import type { AuthPort, AuthUser, RecoveryTokens } from "./types"

export type MemoryAuthAccount = {
  id?: string
  email: string
  password: string
}

export type MemoryAuthPort = AuthPort & {
  setSession(user: AuthUser | null): void
  reset(): void
  /** Demandes de réinitialisation envoyées, pour les tests. */
  sentResets: { email: string; redirectTo: string }[]
  /** Simule le lien reçu par e-mail. */
  issueRecovery(email: string): RecoveryTokens
}

/** Adaptateur Auth en mémoire pour les tests unitaires et d'intégration. */
export function createMemoryAuthPort(accounts: readonly MemoryAuthAccount[] = []): MemoryAuthPort {
  const users = new Map<string, { id: string; email: string; password: string }>()
  for (const account of accounts) {
    const key = account.email.trim().toLowerCase()
    users.set(key, {
      id: account.id ?? randomUUID(),
      email: account.email.trim(),
      password: account.password,
    })
  }

  let currentUser: AuthUser | null = null
  const recoveries = new Map<string, string>()
  const sentResets: MemoryAuthPort["sentResets"] = []

  return {
    async getSession() {
      return currentUser ? { ...currentUser } : null
    },
    async signIn(email, password) {
      const account = users.get(email.trim().toLowerCase())
      if (!account || account.password !== password) {
        return { ok: false, reason: "invalid_credentials" }
      }
      currentUser = { id: account.id, email: account.email }
      return { ok: true, user: { ...currentUser } }
    },
    async signOut() {
      currentUser = null
    },
    sentResets,
    async sendPasswordReset(email, redirectTo) {
      sentResets.push({ email, redirectTo })
    },
    issueRecovery(email) {
      const accessToken = randomUUID()
      recoveries.set(accessToken, email.trim().toLowerCase())
      return { accessToken, refreshToken: randomUUID() }
    },
    async getRecoveryUser(accessToken) {
      const account = users.get(recoveries.get(accessToken) ?? "")
      return account ? { id: account.id, email: account.email } : null
    },
    async updatePassword({ accessToken }, password) {
      const account = users.get(recoveries.get(accessToken) ?? "")
      if (!account) return { ok: false, reason: "invalid_link" }
      if (account.password === password) return { ok: false, reason: "refused" }
      account.password = password
      recoveries.delete(accessToken)
      currentUser = null
      return { ok: true }
    },
    setSession(user) {
      currentUser = user ? { ...user } : null
    },
    reset() {
      currentUser = null
    },
  }
}

const AUTH_GLOBAL_KEY = Symbol.for("zambia.memoryAuth")

type GlobalWithAuth = typeof globalThis & {
  [AUTH_GLOBAL_KEY]?: MemoryAuthPort
}

export function getMemoryAuthPort(): MemoryAuthPort {
  const g = globalThis as GlobalWithAuth
  if (!g[AUTH_GLOBAL_KEY]) {
    g[AUTH_GLOBAL_KEY] = createMemoryAuthPort()
  }
  return g[AUTH_GLOBAL_KEY]
}

export function resetMemoryAuthPort(): void {
  const g = globalThis as GlobalWithAuth
  g[AUTH_GLOBAL_KEY]?.reset()
}

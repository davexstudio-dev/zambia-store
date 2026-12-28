export type AuthUser = {
  id: string
  email: string
}

export type AuthSignInResult =
  { ok: true; user: AuthUser } | { ok: false; reason: "invalid_credentials" | "unconfigured" }

/** Port d'authentification (Supabase Auth en production, mémoire en test). */
export interface AuthPort {
  getSession(headers?: Headers): Promise<AuthUser | null>
  signIn(email: string, password: string): Promise<AuthSignInResult>
  signOut(): Promise<void>
}

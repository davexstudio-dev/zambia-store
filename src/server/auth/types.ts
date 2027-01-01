export type AuthUser = {
  id: string
  email: string
}

export type AuthSignInResult =
  { ok: true; user: AuthUser } | { ok: false; reason: "invalid_credentials" | "unconfigured" }

/** Jetons de la session de récupération, lus dans l'adresse du lien reçu par e-mail. */
export type RecoveryTokens = { accessToken: string; refreshToken: string }

export type AuthPasswordResult = { ok: true } | { ok: false; reason: "invalid_link" | "refused" }

/** Port d'authentification (Supabase Auth en production, mémoire en test). */
export interface AuthPort {
  getSession(headers?: Headers): Promise<AuthUser | null>
  signIn(email: string, password: string): Promise<AuthSignInResult>
  signOut(): Promise<void>
  sendPasswordReset(email: string, redirectTo: string): Promise<void>
  /** Compte auquel le jeton appartient ; `null` s'il est faux ou expiré. */
  getRecoveryUser(accessToken: string): Promise<AuthUser | null>
  /** Change le mot de passe puis ferme toutes les sessions du compte. */
  updatePassword(tokens: RecoveryTokens, password: string): Promise<AuthPasswordResult>
}

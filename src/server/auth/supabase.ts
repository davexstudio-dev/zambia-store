import { createServerClient } from "@supabase/ssr"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

import type { AuthPort, AuthUser } from "./types"

function readSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !publishableKey) return null
  return { url, publishableKey }
}

async function getClient() {
  const env = readSupabasePublicEnv()
  if (!env) return null
  const cookieStore = await cookies()
  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Appelé depuis un Server Component en lecture seule : ignoré sans erreur.
        }
      },
    },
  })
}

/**
 * Client sans cookie ni stockage, pour la récupération : le lien fonctionne alors depuis
 * n'importe quel appareil, et rien ne distingue la réponse d'une demande selon le compte.
 */
function recoveryClient() {
  const env = readSupabasePublicEnv()
  if (!env) return null
  return createClient(env.url, env.publishableKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      flowType: "implicit",
      persistSession: false,
    },
  })
}

/** Adaptateur Supabase Auth basé sur `@supabase/ssr` (e-mail + mot de passe). */
export function createSupabaseAuthPort(): AuthPort {
  return {
    async getSession(): Promise<AuthUser | null> {
      const client = await getClient()
      if (!client) return null
      const { data, error } = await client.auth.getUser()
      // An unconfirmed address proves nothing about who owns it.
      if (error || !data.user?.email || !data.user.email_confirmed_at) return null
      return { id: data.user.id, email: data.user.email }
    },
    async signIn(email, password) {
      const client = await getClient()
      if (!client) {
        return { ok: false, reason: "unconfigured" }
      }
      const { data, error } = await client.auth.signInWithPassword({ email, password })
      if (error || !data.user?.email) {
        return { ok: false, reason: "invalid_credentials" }
      }
      return { ok: true, user: { id: data.user.id, email: data.user.email } }
    },
    async signOut() {
      const client = await getClient()
      if (!client) return
      await client.auth.signOut()
    },
    async sendPasswordReset(email, redirectTo) {
      const client = recoveryClient()
      if (!client) throw new Error("auth not configured")
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo })
      if (error) throw error
    },
    async getRecoveryUser(accessToken) {
      const client = recoveryClient()
      if (!client) return null
      const { data, error } = await client.auth.getUser(accessToken)
      if (error || !data.user?.email) return null
      return { id: data.user.id, email: data.user.email }
    },
    async updatePassword({ accessToken, refreshToken }, password) {
      const client = recoveryClient()
      if (!client) return { ok: false, reason: "invalid_link" }
      const session = await client.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      })
      if (session.error) return { ok: false, reason: "invalid_link" }
      const { error } = await client.auth.updateUser({ password })
      if (error) return { ok: false, reason: "refused" }
      // Les anciennes sessions, volées comprises, ne survivent pas au changement.
      await client.auth.signOut({ scope: "global" })
      return { ok: true }
    },
  }
}

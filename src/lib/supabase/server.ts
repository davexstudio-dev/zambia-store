import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { supabaseEnv } from "./env"

/**
 * Client Supabase pour les Server Components, Server Actions et Route Handlers.
 * À créer à chaque requête : il lit les cookies de la requête en cours.
 */
export async function createClient() {
  const cookieStore = await cookies()
  const { url, publishableKey } = supabaseEnv()

  return createServerClient(url, publishableKey, {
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
          // Appelé depuis un Server Component : les cookies ne sont pas modifiables ici.
          // Sans importance tant qu'un proxy rafraîchira la session (à ajouter avec l'authentification).
        }
      },
    },
  })
}

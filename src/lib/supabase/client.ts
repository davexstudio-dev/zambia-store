import { createBrowserClient } from "@supabase/ssr"
import { supabaseEnv } from "./env"

/** Client Supabase pour les composants client (navigateur). */
export function createClient() {
  const { url, publishableKey } = supabaseEnv()
  return createBrowserClient(url, publishableKey)
}

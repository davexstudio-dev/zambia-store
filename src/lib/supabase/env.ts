import { z } from "zod"

const schema = z.object({
  url: z.url(),
  publishableKey: z.string().min(1),
})

/**
 * Variables publiques Supabase, validées avec zod. Les `process.env.NEXT_PUBLIC_*` doivent être
 * écrits en toutes lettres pour que Next.js les inline dans le bundle navigateur.
 */
export function supabaseEnv() {
  const result = schema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  })
  if (!result.success) {
    throw new Error(
      "Supabase non configuré : renseigner NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (voir .env.schema).",
    )
  }
  return result.data
}

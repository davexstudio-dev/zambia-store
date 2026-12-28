/**
 * Détermine si la route interne `/design-system` est accessible.
 * - Toujours désactivée en production (`VERCEL_ENV === "production"`).
 * - Active en développement local et sur les previews Vercel (`VERCEL_ENV === "preview"`).
 * - Désactivée par défaut si `NODE_ENV === "production"` hors preview, sauf flag explicite `ENABLE_DESIGN_SYSTEM=true`.
 */
export function isDesignSystemEnabled(
  env: { NODE_ENV?: string; VERCEL_ENV?: string; ENABLE_DESIGN_SYSTEM?: string } = process.env,
): boolean {
  if (env.VERCEL_ENV === "production") return false
  if (env.VERCEL_ENV === "preview") return true
  if (env.ENABLE_DESIGN_SYSTEM === "true") return true
  return env.NODE_ENV !== "production"
}

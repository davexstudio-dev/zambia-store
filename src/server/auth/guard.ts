import type { AuthPort } from "./types"

/** True only for a live session of the administrator: forged, expired and other accounts fail. */
export async function isAdminSession(
  auth: AuthPort,
  adminEmail: string | undefined,
): Promise<boolean> {
  const user = await auth.getSession()
  return isAuthorizedAdminEmail(user?.email, adminEmail)
}

/**
 * Vérifie que l'e-mail authentifié correspond exactement à l'unique `ADMIN_EMAIL` configuré.
 * Retourne `false` si l'un des deux est absent.
 */
export function isAuthorizedAdminEmail(
  email: string | undefined | null,
  adminEmail: string | undefined | null,
): boolean {
  if (!email || !adminEmail) return false
  return email.trim().toLowerCase() === adminEmail.trim().toLowerCase()
}

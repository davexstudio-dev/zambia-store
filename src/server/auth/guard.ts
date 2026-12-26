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

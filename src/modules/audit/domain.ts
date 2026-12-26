const FORBIDDEN_KEY_PATTERN = /(password|secret|token|code|email|phone|cookie|auth|key)/i

export type AuditDetails = Record<string, string | number | boolean | null>

/**
 * Filtre les clés sensibles ou personnelles avant stockage dans le journal d'audit.
 */
export function sanitizeAuditDetails(details: Record<string, unknown> = {}): AuditDetails {
  const clean: AuditDetails = {}
  for (const [key, value] of Object.entries(details)) {
    if (FORBIDDEN_KEY_PATTERN.test(key)) continue
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null
    ) {
      clean[key] = value
    }
  }
  return clean
}

export type AuditLogEntry = {
  id: string
  action: string
  entityType: string
  entityId: string
  actorEmail: string
  details: AuditDetails
  createdAt: string
}

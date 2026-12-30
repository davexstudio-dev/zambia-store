export type FieldIssue = {
  path: string
  message: string
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

/** Code d'une erreur oRPC ; `undefined` quand la requête n'a pas abouti (réseau coupé). */
export function readErrorCode(error: unknown): string | undefined {
  return isObject(error) && typeof error.code === "string" ? error.code : undefined
}

/**
 * Lit les erreurs de champs d'un BAD_REQUEST natif oRPC (issu d'un échec de validation Zod).
 * Retourne un tableau vide pour tout autre type d'erreur.
 */
export function readBadRequestIssues(error: unknown): FieldIssue[] {
  if (!isObject(error)) return []
  if (error.code !== "BAD_REQUEST") return []

  const data = error.data
  if (!isObject(data) || !Array.isArray(data.issues)) return []

  const issues: FieldIssue[] = []
  for (const item of data.issues) {
    if (!isObject(item)) continue
    const message = typeof item.message === "string" ? item.message : ""
    const rawPath = item.path
    let path = ""
    if (typeof rawPath === "string") {
      path = rawPath
    } else if (Array.isArray(rawPath)) {
      path = rawPath.map(String).join(".")
    }
    if (message) {
      issues.push({ path, message })
    }
  }
  return issues
}

/** Transforme les erreurs de champs d'un BAD_REQUEST en dictionnaire `champ -> premier message`. */
export function readBadRequestFieldMap(error: unknown): Record<string, string> {
  const map: Record<string, string> = {}
  for (const issue of readBadRequestIssues(error)) {
    if (issue.path && !(issue.path in map)) {
      map[issue.path] = issue.message
    }
  }
  return map
}

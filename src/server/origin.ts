/**
 * CSRF defence for cookie-authenticated mutations: a browser always says where a POST comes
 * from. Callers that send neither header are not browsers, so they carry no victim's cookies.
 */
export function isSameOrigin(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site")
  if (site && site !== "same-origin" && site !== "none") return false

  const origin = headers.get("origin")
  if (!origin) return true
  const host = headers.get("x-forwarded-host") ?? headers.get("host")
  try {
    return new URL(origin).host === host
  } catch {
    // `null` (sandboxed frame, opaque redirect) is not our origin.
    return false
  }
}

/** The refusal, in the shape the oRPC client decodes. */
export function forbiddenRpcResponse(): Response {
  return Response.json(
    { json: { defined: true, code: "FORBIDDEN", status: 403, message: "Accès refusé." } },
    { status: 403, headers: { "cache-control": "no-store" } },
  )
}

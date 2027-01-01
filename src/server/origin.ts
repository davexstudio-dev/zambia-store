import type { Locale } from "@/lib/i18n/config"
import { apiErrorMessage } from "./http"
import { forwardedValues, proxyTrust } from "./trusted-proxy"

type Env = Record<string, string | undefined>

function originOf(address: string): string | undefined {
  return URL.canParse(address) ? new URL(address).origin : undefined
}

/** The addresses the shop is published at, from the configuration and the platform only. */
function canonicalOrigins(env: Env): string[] {
  const vercel = [env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL]
  return [env.SITE_URL, ...vercel.map((host) => host && `https://${host}`)]
    .map((address) => (address ? originOf(address) : undefined))
    .filter((origin) => origin !== undefined)
}

/** The address this request was sent to, when no canonical one is configured. */
function requestedOrigin(request: Request, env: Env): string | undefined {
  const proxied = proxyTrust(env) !== "none"
  const forwarded = (name: string) =>
    proxied ? forwardedValues(request.headers, name)[0] : undefined
  const host = forwarded("x-forwarded-host") ?? request.headers.get("host")
  const scheme = forwarded("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "")
  return host ? originOf(`${scheme}://${host.toLowerCase()}`) : undefined
}

/**
 * CSRF defence for cookie-authenticated mutations: the request must prove it comes from the
 * shop, with a matching `Origin` or with `Sec-Fetch-Site: same-origin`.
 */
export function isSameOrigin(request: Request, env: Env = process.env): boolean {
  const site = request.headers.get("sec-fetch-site")
  if (site && site !== "same-origin" && site !== "none") return false

  const origin = request.headers.get("origin")
  if (!origin) return site === "same-origin"

  const allowed = canonicalOrigins(env)
  // A development server is reached on localhost whatever SITE_URL says.
  if (allowed.length === 0 || env.NODE_ENV === "development") {
    const requested = requestedOrigin(request, env)
    if (requested) allowed.push(requested)
  }
  // `null` (sandboxed frame, opaque redirect) parses to nothing and is not our origin.
  const sent = originOf(origin)
  return sent !== undefined && allowed.includes(sent)
}

/** The refusal, in the shape the oRPC client decodes. */
export function forbiddenRpcResponse(locale: Locale): Response {
  return Response.json(
    {
      json: {
        defined: true,
        code: "FORBIDDEN",
        status: 403,
        message: apiErrorMessage("forbidden", locale),
      },
    },
    { status: 403, headers: { "cache-control": "no-store" } },
  )
}

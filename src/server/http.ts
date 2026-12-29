import { NextResponse } from "next/server"
import type { z } from "zod"

import type { Locale } from "@/lib/i18n/config"
import { logError } from "./log"

/** Error messages of the few routes that live outside oRPC (binary files, cron). */
const MESSAGES = {
  badRequest: { fr: "Requête invalide.", en: "Invalid request." },
  unauthorized: { fr: "Non autorisé.", en: "Unauthorized." },
  unknownOrder: { fr: "Commande ou code invalide.", en: "Invalid order or code." },
  forbidden: { fr: "Accès refusé.", en: "Access denied." },
  rateLimited: {
    fr: "Trop de requêtes, réessayez plus tard.",
    en: "Too many requests, try again later.",
  },
  // Never says what is missing: the configuration is not the visitor's business.
  unavailable: {
    fr: "Service temporairement indisponible.",
    en: "Service temporarily unavailable.",
  },
  internal: { fr: "Une erreur interne est survenue.", en: "An internal error occurred." },
} satisfies Record<string, Record<Locale, string>>

export type ApiErrorKind = keyof typeof MESSAGES

const STATUS: Record<ApiErrorKind, number> = {
  badRequest: 400,
  unauthorized: 401,
  unknownOrder: 401,
  forbidden: 403,
  rateLimited: 429,
  unavailable: 503,
  internal: 500,
}

export function apiErrorMessage(kind: ApiErrorKind, locale: Locale): string {
  return MESSAGES[kind][locale]
}

export function localeFrom(headers: Headers): Locale {
  return headers.get("accept-language")?.trim().toLowerCase().startsWith("en") ? "en" : "fr"
}

export function apiError(kind: ApiErrorKind, locale: Locale, headers?: HeadersInit): NextResponse {
  const merged = new Headers(headers)
  merged.set("cache-control", "no-store")
  return NextResponse.json(
    { error: apiErrorMessage(kind, locale) },
    { status: STATUS[kind], headers: merged },
  )
}

/** The few JSON bodies of these routes are a handful of short fields. */
const MAX_BODY_BYTES = 16 * 1024

/**
 * Reads at most `MAX_BODY_BYTES`, counting what actually arrives: `Content-Length` is only
 * what the sender claims. `null` when the body is larger or is not JSON.
 */
async function readJson(request: Request): Promise<unknown> {
  if (!request.body) return null
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BODY_BYTES) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"))
  } catch {
    return null
  }
}

/** JSON body checked against a schema; `null` when it is absent, too large or does not match. */
export async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<T | null> {
  const result = schema.safeParse(await readJson(request).catch(() => null))
  return result.success ? result.data : null
}

/** Any uncaught failure is logged without its message and answered with a neutral 500. */
export function withApiErrors(
  scope: string,
  handler: (request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      return await handler(request)
    } catch (error) {
      logError(scope, error)
      return apiError("internal", localeFrom(request.headers))
    }
  }
}

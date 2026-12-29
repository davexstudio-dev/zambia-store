import { oc } from "@orpc/contract"
import { z } from "zod"

/**
 * Contrat de base : erreurs communes à toutes les opérations.
 * Les échecs de schéma Zod renvoient nativement BAD_REQUEST (400) avec les champs fautifs.
 */
export const baseErrors = {
  NOT_FOUND: {
    status: 404,
    message: "Ressource introuvable.",
  },
  UNAUTHORIZED: {
    status: 401,
    message: "Authentification requise.",
  },
  FORBIDDEN: {
    status: 403,
    message: "Accès refusé.",
  },
  RATE_LIMITED: {
    status: 429,
    message: "Trop de requêtes, réessayez plus tard.",
    data: z.object({ retryAfterSeconds: z.number().int().nonnegative() }),
  },
  CONFLICT: {
    status: 409,
    message: "Conflit avec l'état actuel de la ressource.",
  },
  INTERNAL: {
    status: 500,
    message: "Une erreur interne est survenue.",
  },
} as const

export const base = oc.errors(baseErrors)

export type BaseErrorCode = keyof typeof baseErrors

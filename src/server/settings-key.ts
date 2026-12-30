import { z } from "zod"

/** Clé AES-256 des réglages chiffrés : 32 octets écrits en hexadécimal. */
const settingsKeySchema = z
  .string({ error: "SETTINGS_ENCRYPTION_KEY est absente." })
  .regex(
    /^[0-9a-fA-F]{64}$/,
    "SETTINGS_ENCRYPTION_KEY est invalide : 64 caractères hexadécimaux (32 octets) attendus.",
  )

/** Lève une erreur lisible, sans jamais citer la valeur reçue. */
export function requireSettingsKey(env: Record<string, string | undefined>): string {
  const parsed = settingsKeySchema.safeParse(env.SETTINGS_ENCRYPTION_KEY)
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message)
  return parsed.data
}

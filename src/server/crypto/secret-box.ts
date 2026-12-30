import "server-only"

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"

const ALGORITHM = "aes-256-gcm"

/**
 * Chiffrement authentifié au repos. `context` (le nom du réglage) est lié au texte chiffré :
 * une valeur recopiée sur une autre ligne ne se déchiffre pas.
 */
export function seal(plain: string, keyHex: string, context: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv(ALGORITHM, Buffer.from(keyHex, "hex"), iv)
  cipher.setAAD(Buffer.from(context))
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()])
  return ["v1", iv, cipher.getAuthTag(), data]
    .map((part) => (typeof part === "string" ? part : part.toString("base64url")))
    .join(".")
}

/** Rend `null` si la clé, le contexte ou le texte chiffré ne correspondent pas. */
export function open(sealed: string, keyHex: string, context: string): string | null {
  const [version, iv, tag, data, ...extra] = sealed.split(".")
  if (version !== "v1" || !iv || !tag || !data || extra.length > 0) return null
  try {
    const decipher = createDecipheriv(
      ALGORITHM,
      Buffer.from(keyHex, "hex"),
      Buffer.from(iv, "base64url"),
      { authTagLength: 16 },
    )
    decipher.setAAD(Buffer.from(context))
    decipher.setAuthTag(Buffer.from(tag, "base64url"))
    return Buffer.concat([
      decipher.update(Buffer.from(data, "base64url")),
      decipher.final(),
    ]).toString("utf8")
  } catch {
    return null
  }
}

export type EmailMode = "sandbox" | "live"

export type ServerConfig = {
  adminEmail: string | undefined
  databaseUrl: string | undefined
  cronSecret: string | undefined
  resendApiKey: string | undefined
  emailFrom: string | undefined
  emailMode: EmailMode
  /** Public origin, used for links in e-mails. */
  siteUrl: string
  /** Clé AES-256 (hexadécimal) des coordonnées de paiement chiffrées en base. */
  settingsEncryptionKey: string | undefined
}

export function readServerConfig(
  env: Record<string, string | undefined> = process.env,
): ServerConfig {
  const emailMode: EmailMode = env.EMAIL_MODE === "live" ? "live" : "sandbox"
  return {
    adminEmail: env.ADMIN_EMAIL,
    databaseUrl: env.DATABASE_URL,
    cronSecret: env.CRON_SECRET,
    resendApiKey: env.RESEND_API_KEY,
    emailFrom: env.EMAIL_FROM,
    emailMode,
    settingsEncryptionKey: env.SETTINGS_ENCRYPTION_KEY,
    siteUrl: (
      env.SITE_URL ||
      (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
      "http://localhost:3000"
    ).replace(/\/+$/, ""),
  }
}

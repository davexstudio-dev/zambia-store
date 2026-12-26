export type EmailMode = "sandbox" | "live"

export type ServerConfig = {
  adminEmail: string | undefined
  databaseUrl: string | undefined
  cronSecret: string | undefined
  resendApiKey: string | undefined
  emailFrom: string | undefined
  emailMode: EmailMode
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
  }
}

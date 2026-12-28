import type { JobDeps } from "@/modules/jobs/server"
import type { ServerConfig } from "./config"
import type { MailPort } from "./mail/types"
import type { RateLimiters } from "./rate-limit"
import type { ProofStoragePort } from "./storage/proof-port"

export type JobDepsSource = {
  mail: MailPort
  proofStorage: ProofStoragePort
  config: ServerConfig
  rateLimiters: RateLimiters
}

export function jobDepsFrom({ mail, proofStorage, config, rateLimiters }: JobDepsSource): JobDeps {
  return {
    mail,
    proofStorage,
    adminEmail: config.adminEmail,
    emailMode: config.emailMode,
    siteUrl: config.siteUrl,
    recipientLimiter: rateLimiters["mail-destinataire"],
  }
}

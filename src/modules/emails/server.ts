import "server-only"

import { randomUUID } from "node:crypto"
import { desc } from "drizzle-orm"

import { emailDeliveries } from "@/db/schema"
import type { Db } from "@/db/types"
import type { Locale } from "@/lib/i18n/config"
import { sanitizeJobError } from "@/modules/jobs/domain"
import type { EmailMode } from "@/server/config"
import type { MailPort } from "@/server/mail/types"
import type { RateLimiter } from "@/server/rate-limit"
import {
  type EmailDeliveryItem,
  type EmailDeliveryStatus,
  type EmailEvent,
  maskEmail,
} from "./domain"
import { renderEmailTemplate } from "./template"

export type EmailsDatabase = Db

export type DeliverEmailInput = {
  event: EmailEvent
  recipientEmail: string
  isAdminRecipient: boolean
  emailMode: EmailMode
  locale: Locale
  orderNumber: string | null
  savNumber?: string
  reason?: string
  trackingUrl: string
  /** Same key, same journal line: a retry updates it instead of adding one. */
  dedupeKey?: string
  recipientLimiter?: RateLimiter
  nowMs?: number
}

async function attemptSend(
  mail: MailPort,
  input: DeliverEmailInput,
): Promise<{ status: EmailDeliveryStatus; lastError: string | null }> {
  // In `sandbox` only the administrator receives messages.
  if (input.emailMode === "sandbox" && !input.isAdminRecipient) {
    return { status: "non_envoye_sandbox", lastError: null }
  }
  if (mail.configured === false) {
    return { status: "non_envoye_config", lastError: null }
  }
  if (input.recipientLimiter) {
    const { success } = await input.recipientLimiter.limit(input.recipientEmail.toLowerCase())
    if (!success) return { status: "non_envoye_limite", lastError: null }
  }
  try {
    const rendered = await renderEmailTemplate(input)
    await mail.send({
      to: input.recipientEmail,
      ...rendered,
      idempotencyKey: input.dedupeKey,
    })
    return { status: "envoye", lastError: null }
  } catch (error) {
    return {
      status: "echoue",
      lastError: sanitizeJobError(error instanceof Error ? error.message : String(error)),
    }
  }
}

/** Sends one transactional message according to `EMAIL_MODE` and journals the outcome. */
export async function deliverTransactionalEmail(
  db: Db,
  mail: MailPort,
  input: DeliverEmailInput,
): Promise<EmailDeliveryItem> {
  const nowMs = input.nowMs ?? Date.now()
  const outcome = await attemptSend(mail, input)

  const [row] = await db
    .insert(emailDeliveries)
    .values({
      id: randomUUID(),
      dedupeKey: input.dedupeKey ?? null,
      event: input.event,
      recipientMasked: maskEmail(input.recipientEmail),
      locale: input.locale,
      orderNumber: input.orderNumber,
      ...outcome,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    })
    .onConflictDoUpdate({
      target: emailDeliveries.dedupeKey,
      set: { ...outcome, updatedAtMs: nowMs },
    })
    .returning()
  if (!row) throw new Error("Journal d'envoi indisponible.")
  return mapDelivery(row)
}

function mapDelivery(row: typeof emailDeliveries.$inferSelect): EmailDeliveryItem {
  return {
    id: row.id,
    event: row.event as EmailEvent,
    recipientMasked: row.recipientMasked,
    locale: row.locale as Locale,
    orderNumber: row.orderNumber,
    status: row.status as EmailDeliveryStatus,
    lastError: row.lastError,
    createdAt: new Date(row.createdAtMs).toISOString(),
    updatedAt: new Date(row.updatedAtMs).toISOString(),
  }
}

export async function listEmailDeliveriesAdmin(db: Db): Promise<EmailDeliveryItem[]> {
  const rows = await db
    .select()
    .from(emailDeliveries)
    .orderBy(desc(emailDeliveries.createdAtMs))
    .limit(200)
  return rows.map(mapDelivery)
}

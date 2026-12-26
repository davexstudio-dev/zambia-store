import "server-only"

import { randomUUID } from "node:crypto"
import { desc } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { emailDeliveries } from "@/db/schema"
import type { Locale } from "@/lib/i18n/config"
import { sanitizeJobError } from "@/modules/jobs/domain"
import type { EmailMode } from "@/server/config"
import type { MailPort } from "@/server/mail/types"
import {
  type EmailDeliveryItem,
  type EmailDeliveryStatus,
  type EmailEvent,
  maskEmail,
  renderEmailTemplate,
} from "./domain"

export type EmailsDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select" | "update"
>

export type DeliverEmailInput = {
  event: EmailEvent
  recipientEmail: string
  isAdminRecipient: boolean
  emailMode: EmailMode
  locale: Locale
  orderNumber: string
  savNumber?: string
  reason?: string
  trackingUrl: string
  nowMs?: number
}

/**
 * Livre un e-mail transactionnel en respectant strictement `EMAIL_MODE` :
 * en `sandbox`, seuls les e-mails destinés à l'administrateur partent ;
 * ceux destinés aux clientes sont enregistrés `non_envoye_sandbox`.
 */
export async function deliverTransactionalEmail(
  db: EmailsDatabase,
  mail: MailPort,
  input: DeliverEmailInput,
): Promise<EmailDeliveryItem> {
  const nowMs = input.nowMs ?? Date.now()
  const id = randomUUID()
  const recipientMasked = maskEmail(input.recipientEmail)

  if (input.emailMode === "sandbox" && !input.isAdminRecipient) {
    await db.insert(emailDeliveries).values({
      id,
      event: input.event,
      recipientMasked,
      locale: input.locale,
      orderNumber: input.orderNumber,
      status: "non_envoye_sandbox",
      lastError: null,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    })
    return {
      id,
      event: input.event,
      recipientMasked,
      locale: input.locale,
      orderNumber: input.orderNumber,
      status: "non_envoye_sandbox",
      lastError: null,
      createdAt: new Date(nowMs).toISOString(),
      updatedAt: new Date(nowMs).toISOString(),
    }
  }

  const rendered = renderEmailTemplate({
    event: input.event,
    locale: input.locale,
    orderNumber: input.orderNumber,
    savNumber: input.savNumber,
    reason: input.reason,
    trackingUrl: input.trackingUrl,
  })

  let status: EmailDeliveryStatus = "envoye"
  let lastError: string | null = null

  try {
    await mail.send({
      to: input.recipientEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    })
  } catch (error) {
    status = "echoue"
    lastError = sanitizeJobError(error instanceof Error ? error.message : String(error))
  }

  await db.insert(emailDeliveries).values({
    id,
    event: input.event,
    recipientMasked,
    locale: input.locale,
    orderNumber: input.orderNumber,
    status,
    lastError,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  })

  return {
    id,
    event: input.event,
    recipientMasked,
    locale: input.locale,
    orderNumber: input.orderNumber,
    status,
    lastError,
    createdAt: new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  }
}

export async function listEmailDeliveriesAdmin(db: EmailsDatabase): Promise<EmailDeliveryItem[]> {
  const rows = await db.select().from(emailDeliveries).orderBy(desc(emailDeliveries.createdAtMs))

  return rows.map((row) => ({
    id: row.id,
    event: row.event as EmailEvent,
    recipientMasked: row.recipientMasked,
    locale: row.locale as Locale,
    orderNumber: row.orderNumber,
    status: row.status as EmailDeliveryStatus,
    lastError: row.lastError,
    createdAt: new Date(row.createdAtMs).toISOString(),
    updatedAt: new Date(row.updatedAtMs).toISOString(),
  }))
}

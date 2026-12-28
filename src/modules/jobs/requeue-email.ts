import "server-only"

import { eq } from "drizzle-orm"

import { emailDeliveries, jobs } from "@/db/schema"
import type { Db } from "@/db/types"
import { recordAuditLog } from "@/modules/audit/server"

/** Puts the job behind an unsent delivery back in the queue, with a fresh set of attempts. */
export async function requeueEmail(
  db: Db,
  deliveryId: string,
  actorEmail: string,
  nowMs: number,
): Promise<"queued" | "not_found" | "already_sent"> {
  const [delivery] = await db
    .select()
    .from(emailDeliveries)
    .where(eq(emailDeliveries.id, deliveryId))
  if (!delivery?.dedupeKey) return "not_found"
  if (delivery.status === "envoye") return "already_sent"

  const updated = await db
    .update(jobs)
    .set({
      status: "en_attente",
      attempts: 0,
      runAtMs: nowMs,
      lockedAtMs: null,
      updatedAtMs: nowMs,
    })
    .where(eq(jobs.idempotencyKey, delivery.dedupeKey))
    .returning({ id: jobs.id })
  if (updated.length === 0) return "not_found"

  await recordAuditLog(db, {
    action: "email.requeued",
    entityType: "email_delivery",
    entityId: deliveryId,
    actorEmail,
    nowMs,
  })
  return "queued"
}

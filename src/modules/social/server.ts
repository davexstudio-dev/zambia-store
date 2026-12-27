import "server-only"

import { randomUUID } from "node:crypto"
import { and, desc, eq } from "drizzle-orm"

import { socialPosts } from "@/db/schema"
import type { Db } from "@/db/types"
import { recordAuditLog } from "@/modules/audit/server"
import { enqueueJob } from "@/modules/jobs/queue"
import type { SocialPost } from "@/modules/social/domain"

function toSocialPost(row: typeof socialPosts.$inferSelect): SocialPost {
  return {
    id: row.id,
    message: row.message,
    productSlug: row.productSlug,
    status: row.status === "publiee_simulee" ? "publiee_simulee" : "planifiee",
    scheduledAt: new Date(row.scheduledAtMs).toISOString(),
    publishedAt: row.publishedAtMs ? new Date(row.publishedAtMs).toISOString() : null,
  }
}

export async function scheduleSocialPost(
  db: Db,
  input: { message: string; productSlug?: string; scheduledAt: string },
  actorEmail: string,
  nowMs: number,
): Promise<SocialPost> {
  return db.transaction(async (tx) => {
    const id = randomUUID()
    const scheduledAtMs = Date.parse(input.scheduledAt)
    const [row] = await tx
      .insert(socialPosts)
      .values({
        id,
        message: input.message.trim(),
        productSlug: input.productSlug || null,
        status: "planifiee",
        scheduledAtMs,
        createdAtMs: nowMs,
      })
      .returning()
    if (!row) throw new Error("Social post not saved")
    await enqueueJob(tx, {
      type: "social_post_simulated",
      payload: { postId: id },
      idempotencyKey: `social:${id}`,
      runAtMs: scheduledAtMs,
      nowMs,
    })
    await recordAuditLog(tx, {
      action: "social_post.scheduled",
      entityType: "social_post",
      entityId: id,
      actorEmail,
      details: { scheduledAt: input.scheduledAt },
      nowMs,
    })
    return toSocialPost(row)
  })
}

export async function listSocialPosts(db: Db): Promise<SocialPost[]> {
  const rows = await db.select().from(socialPosts).orderBy(desc(socialPosts.createdAtMs)).limit(100)
  return rows.map(toSocialPost)
}

/** Marks a post as published. No request is made to any social network. */
export async function publishSocialPostSimulated(db: Db, id: string, nowMs: number): Promise<void> {
  await db
    .update(socialPosts)
    .set({ status: "publiee_simulee", publishedAtMs: nowMs })
    .where(and(eq(socialPosts.id, id), eq(socialPosts.status, "planifiee")))
}

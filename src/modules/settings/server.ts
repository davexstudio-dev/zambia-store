import "server-only"

import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { settings } from "@/db/schema"
import { recordAuditLog } from "@/modules/audit/server"
import {
  type BusinessSettings,
  DEFAULT_SETTINGS,
  type SettingKey,
  validateSettingValue,
} from "./domain"

export type SettingsDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select" | "update"
>

export async function getBusinessSettings(db: SettingsDatabase): Promise<BusinessSettings> {
  const rows = await db.select().from(settings)
  const result: BusinessSettings = { ...DEFAULT_SETTINGS }
  for (const row of rows) {
    if (row.key === "order_cancel_days" || row.key === "order_anonymize_days") {
      result[row.key] = row.valueInt
    }
  }
  return result
}

export async function updateBusinessSetting(
  db: SettingsDatabase,
  key: SettingKey,
  value: unknown,
  actorEmail: string,
  nowMs: number,
): Promise<{ ok: true; settings: BusinessSettings } | { ok: false; message: string }> {
  const validated = validateSettingValue(key, value)
  if (!validated.ok) return validated

  await db
    .insert(settings)
    .values({
      key,
      valueInt: validated.value,
      updatedBy: actorEmail,
      updatedAtMs: nowMs,
    })
    .onConflictDoUpdate({
      target: settings.key,
      set: {
        valueInt: validated.value,
        updatedBy: actorEmail,
        updatedAtMs: nowMs,
      },
    })

  await recordAuditLog(db, {
    action: "setting.updated",
    entityType: "setting",
    entityId: key,
    actorEmail,
    details: { key, value: validated.value },
    nowMs,
  })

  return { ok: true, settings: await getBusinessSettings(db) }
}

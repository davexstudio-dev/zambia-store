import "server-only"

import { eq } from "drizzle-orm"

import { paymentSettings } from "@/db/schema"
import type { Db } from "@/db/types"
import { recordAuditLog } from "@/modules/audit/server"
import {
  OVERRIDE_KEYS,
  type PaymentOverrides,
  resolvePaymentMethods,
} from "@/modules/orders/domain"
import { open, seal } from "@/server/crypto/secret-box"
import { logError } from "@/server/log"

import {
  type AdminPaymentMethod,
  maskPaymentValue,
  PAYMENT_METHOD_IDS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethodId,
} from "./domain"

const contextOf = (id: string) => `payment:${id}`

/**
 * Coordonnées à montrer sur la page de paiement et le reçu. Une valeur absente ou illisible
 * laisse la valeur fictive, qui reste marquée DÉMO.
 */
export async function loadPaymentMethods(db: Db, key: string | undefined) {
  const overrides: PaymentOverrides = {}
  for (const row of await db.select().from(paymentSettings)) {
    const id = PAYMENT_METHOD_IDS.find((entry) => entry === row.method)
    if (!id) continue
    const value = key ? open(row.encryptedValue, key, contextOf(id)) : null
    if (value === null) logError("payments.unreadable", new Error(`méthode ${id}`))
    else overrides[OVERRIDE_KEYS[id]] = value
  }
  return resolvePaymentMethods(overrides)
}

export async function listPaymentSettingsAdmin(
  db: Db,
  key: string,
): Promise<AdminPaymentMethod[]> {
  const rows = await db.select().from(paymentSettings)
  return PAYMENT_METHOD_IDS.map((id) => {
    const row = rows.find((entry) => entry.method === id)
    const value = row ? open(row.encryptedValue, key, contextOf(id)) : null
    return {
      id,
      label: PAYMENT_METHOD_LABELS[id],
      configured: Boolean(row),
      maskedValue: value === null ? null : maskPaymentValue(value),
      updatedAt: row ? new Date(row.updatedAtMs).toISOString() : null,
    }
  })
}

/** Remplace la valeur ; une valeur vide la retire. Le journal ne la contient jamais. */
export async function setPaymentSetting(
  db: Db,
  key: string,
  input: { id: PaymentMethodId; value: string },
  actorEmail: string,
  nowMs: number,
): Promise<void> {
  const value = input.value.trim()
  if (value) {
    const row = {
      encryptedValue: seal(value, key, contextOf(input.id)),
      updatedBy: actorEmail,
      updatedAtMs: nowMs,
    }
    await db
      .insert(paymentSettings)
      .values({ method: input.id, ...row })
      .onConflictDoUpdate({ target: paymentSettings.method, set: row })
  } else {
    await db.delete(paymentSettings).where(eq(paymentSettings.method, input.id))
  }
  await recordAuditLog(db, {
    action: value ? "payment_settings.updated" : "payment_settings.removed",
    entityType: "payment_setting",
    entityId: input.id,
    actorEmail,
    nowMs,
  })
}

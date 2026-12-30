import "server-only"

import { count } from "drizzle-orm"

import { emailDeliveries, orders, paymentProofs, savRequests } from "@/db/schema"
import type { Db } from "@/db/types"
import { listPaymentSettingsAdmin } from "@/modules/payments/server"

import type { DashboardSummary } from "./domain"

/** Compteurs réels, un `GROUP BY status` par table. */
export async function getDashboardSummary(db: Db, settingsKey: string): Promise<DashboardSummary> {
  const payments = await listPaymentSettingsAdmin(db, settingsKey)
  const [byOrder, byProof, bySav, byEmail] = await Promise.all(
    [orders, paymentProofs, savRequests, emailDeliveries].map(async (table) => {
      const rows = await db
        .select({ status: table.status, total: count() })
        .from(table)
        .groupBy(table.status)
      return new Map(rows.map((row) => [row.status, row.total]))
    }),
  )
  const sum = (map: Map<string, number> | undefined, ...statuses: string[]) =>
    statuses.reduce((total, status) => total + (map?.get(status) ?? 0), 0)

  return {
    unreadablePayments: payments.filter((p) => p.configured && p.maskedValue === null).length,
    orders: {
      recue: sum(byOrder, "recue"),
      validee: sum(byOrder, "validee"),
      en_suivi: sum(byOrder, "en_suivi"),
      annulee: sum(byOrder, "annulee"),
    },
    pendingProofs: sum(byProof, "en_attente"),
    openSav: sum(bySav, "ouverte", "en_cours"),
    failedEmails: sum(byEmail, "echoue"),
    unsentEmails: sum(byEmail, "non_envoye_sandbox", "non_envoye_config", "non_envoye_limite"),
  }
}

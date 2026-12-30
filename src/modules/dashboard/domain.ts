import type { OrderStatus } from "@/modules/orders/domain"

export type DashboardSummary = {
  orders: Record<OrderStatus, number>
  pendingProofs: number
  openSav: number
  failedEmails: number
  /** Messages retenus : mode sandbox, configuration absente ou quota. */
  unsentEmails: number
  unreadablePayments: number
}

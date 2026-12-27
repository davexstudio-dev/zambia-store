import type { EmailDeliveryStatus, EmailEvent } from "@/modules/emails/domain"
import type { OrderStatus, ProofStatus } from "@/modules/orders/domain"
import type { SavStatus } from "@/modules/sav/domain"

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  recue: "Reçue",
  validee: "Validée",
  en_suivi: "En suivi",
  annulee: "Annulée",
}

export const PROOF_STATUS_LABELS: Record<ProofStatus, string> = {
  en_attente: "En attente",
  acceptee: "Acceptée",
  rejetee: "Rejetée",
}

export const SAV_STATUS_LABELS: Record<SavStatus, string> = {
  ouverte: "Ouverte",
  en_cours: "En cours",
  resolue: "Résolue",
}

export const EMAIL_STATUS_LABELS: Record<EmailDeliveryStatus, string> = {
  en_attente: "En attente d'envoi",
  envoye: "Envoyé",
  echoue: "Échec",
  non_envoye_sandbox: "Non envoyé (mode test, domaine non vérifié)",
  non_envoye_config: "Non envoyé (service e-mail non configuré)",
  non_envoye_limite: "Non envoyé (limite par destinataire)",
}

export const EMAIL_EVENT_LABELS: Record<EmailEvent, string> = {
  order_received: "Commande reçue",
  proof_received: "Preuve reçue",
  proof_accepted: "Preuve acceptée",
  proof_rejected: "Preuve rejetée",
  order_validated: "Commande validée",
  order_shipped: "Commande en suivi",
  order_cancelled: "Commande annulée",
  sav_reply: "Réponse SAV",
  admin_new_order: "Admin : nouvelle commande",
  admin_proof_pending: "Admin : preuve à examiner",
  admin_new_sav: "Admin : nouvelle demande SAV",
}

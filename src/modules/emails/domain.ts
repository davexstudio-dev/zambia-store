import type { Locale } from "@/lib/i18n/config"

export const EMAIL_EVENTS = [
  "order_received",
  "proof_received",
  "proof_accepted",
  "proof_rejected",
  "order_validated",
  "order_shipped",
  "order_cancelled",
  "sav_reply",
  "admin_new_order",
  "admin_proof_pending",
  "admin_new_sav",
] as const
export type EmailEvent = (typeof EMAIL_EVENTS)[number]

export const EMAIL_DELIVERY_STATUSES = [
  "en_attente",
  "envoye",
  "echoue",
  "non_envoye_sandbox",
] as const
export type EmailDeliveryStatus = (typeof EMAIL_DELIVERY_STATUSES)[number]

export function maskEmail(email: string): string {
  const at = email.indexOf("@")
  if (at <= 0) return "***"
  const local = email.slice(0, at)
  const domain = email.slice(at + 1)
  if (!domain) return "***"
  if (local.length <= 1) return `*@${domain}`
  return `${local[0]}***@${domain}`
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

export type EmailTemplateInput = {
  event: EmailEvent
  locale: Locale
  orderNumber: string
  savNumber?: string
  reason?: string
  trackingUrl: string
}

export type RenderedEmail = {
  subject: string
  html: string
  text: string
}

const COPY: Record<EmailEvent, Record<Locale, { subject: string; body: string }>> = {
  order_received: {
    fr: {
      subject: "Commande reçue",
      body: "Nous avons bien enregistré votre commande. Retrouvez le suivi en ligne (utilisez le code de suivi remis sur votre reçu).",
    },
    en: {
      subject: "Order received",
      body: "We have received your order. Check its status online using the tracking code from your receipt.",
    },
  },
  proof_received: {
    fr: {
      subject: "Preuve de paiement reçue",
      body: "Votre preuve de paiement a été reçue et est en cours de vérification.",
    },
    en: {
      subject: "Payment proof received",
      body: "Your payment proof has been received and is pending review.",
    },
  },
  proof_accepted: {
    fr: {
      subject: "Preuve de paiement acceptée",
      body: "Votre preuve de paiement a été validée par notre équipe.",
    },
    en: {
      subject: "Payment proof accepted",
      body: "Your payment proof has been approved by our team.",
    },
  },
  proof_rejected: {
    fr: {
      subject: "Preuve de paiement rejetée",
      body: "Votre preuve n'a pas pu être validée. Vous pouvez en déposer une nouvelle depuis la page de suivi.",
    },
    en: {
      subject: "Payment proof rejected",
      body: "Your payment proof could not be approved. You may upload a new one from the tracking page.",
    },
  },
  order_validated: {
    fr: {
      subject: "Commande validée",
      body: "Votre commande est validée et passe en préparation.",
    },
    en: {
      subject: "Order validated",
      body: "Your order has been validated and is being prepared.",
    },
  },
  order_shipped: {
    fr: {
      subject: "Commande expédiée",
      body: "Votre commande est en suivi de livraison.",
    },
    en: {
      subject: "Order shipped",
      body: "Your order is now in transit.",
    },
  },
  order_cancelled: {
    fr: {
      subject: "Commande annulée",
      body: "Votre commande a été annulée.",
    },
    en: {
      subject: "Order cancelled",
      body: "Your order has been cancelled.",
    },
  },
  sav_reply: {
    fr: {
      subject: "Réponse du service après-vente",
      body: "Une nouvelle réponse a été ajoutée à votre demande SAV.",
    },
    en: {
      subject: "After-sales support reply",
      body: "A new reply has been posted to your support request.",
    },
  },
  admin_new_order: {
    fr: {
      subject: "[Admin] Nouvelle commande",
      body: "Une nouvelle commande vient d'être enregistrée dans l'administration.",
    },
    en: {
      subject: "[Admin] New order",
      body: "A new order has been recorded in the admin dashboard.",
    },
  },
  admin_proof_pending: {
    fr: {
      subject: "[Admin] Preuve à examiner",
      body: "Une preuve de paiement attend votre validation.",
    },
    en: {
      subject: "[Admin] Payment proof pending",
      body: "A payment proof is waiting for your review.",
    },
  },
  admin_new_sav: {
    fr: {
      subject: "[Admin] Nouvelle demande SAV",
      body: "Une nouvelle demande SAV a été ouverte.",
    },
    en: {
      subject: "[Admin] New support request",
      body: "A new after-sales support request has been opened.",
    },
  },
}

/**
 * Produit un modèle d'e-mail HTML (une colonne mobile) et texte.
 * Par sécurité, aucun champ de code de suivi secret n'est accepté ni rendu.
 */
export function renderEmailTemplate(input: EmailTemplateInput): RenderedEmail {
  const copy = COPY[input.event][input.locale]
  const ref = input.savNumber ? `${input.orderNumber} / ${input.savNumber}` : input.orderNumber
  const subject = `${copy.subject} — ${ref}`
  const safeReason = input.reason ? escapeHtml(input.reason) : null
  const safeUrl = escapeHtml(input.trackingUrl)

  const html = `<!doctype html>
<html lang="${input.locale}">
  <body style="font-family: system-ui, sans-serif; color: #090909; background: #ffffff; margin: 0; padding: 16px;">
    <table role="presentation" style="width: 100%; max-width: 560px; margin: 0 auto; border: 1px solid #e4e4e0; padding: 24px;">
      <tr>
        <td>
          <h1 style="font-size: 18px; margin: 0 0 12px 0;">ZAMBIA STORE</h1>
          <p style="font-size: 15px; line-height: 1.5; margin: 0 0 12px 0;"><strong>${escapeHtml(copy.subject)}</strong> (${escapeHtml(ref)})</p>
          <p style="font-size: 15px; line-height: 1.5; margin: 0 0 12px 0;">${escapeHtml(copy.body)}</p>
          ${safeReason ? `<p style="font-size: 14px; color: #b3261e; margin: 0 0 12px 0;">${safeReason}</p>` : ""}
          <p style="margin: 16px 0;"><a href="${safeUrl}" style="color: #090909; font-weight: 600;">${safeUrl}</a></p>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const textLines = [
    "ZAMBIA STORE",
    `${copy.subject} (${ref})`,
    "",
    copy.body,
    ...(input.reason ? [input.reason] : []),
    "",
    input.trackingUrl,
  ]

  return {
    subject,
    html,
    text: textLines.join("\n"),
  }
}

export type EmailDeliveryItem = {
  id: string
  event: EmailEvent
  recipientMasked: string
  locale: Locale
  orderNumber: string | null
  status: EmailDeliveryStatus
  lastError: string | null
  createdAt: string
  updatedAt: string
}

"use client"

import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import type { Locale } from "@/lib/i18n/config"
import type { PaymentMethodInstruction } from "@/modules/orders/domain"

export const PAYMENT_UNAVAILABLE: Record<Locale, string> = {
  fr: "Les coordonnées de paiement sont momentanément indisponibles. Ne payez pas : contactez la boutique.",
  en: "Payment details are unavailable for now. Do not pay: please contact the shop.",
}

const COPY = {
  fr: {
    title: "Instructions de paiement",
    amount: "Montant exact :",
    reference: "Motif :",
    copy: "Copier",
    copied: "Copié !",
    account: {
      wave: "Numéro Wave",
      orange_money: "Numéro Orange Money",
      mtn_momo: "Numéro MTN MoMo",
      virement: "IBAN",
    },
    transfer: "Virement bancaire",
  },
  en: {
    title: "Payment instructions",
    amount: "Exact amount:",
    reference: "Reference:",
    copy: "Copy",
    copied: "Copied!",
    account: {
      wave: "Wave number",
      orange_money: "Orange Money number",
      mtn_momo: "MTN MoMo number",
      virement: "IBAN",
    },
    transfer: "Bank transfer",
  },
} satisfies Record<Locale, unknown>

/** Where to pay, with copy buttons. Fictional coordinates carry the DEMO badge. */
export function PaymentInstructions({
  locale,
  methods,
  orderNumber,
  totalFcfa,
  layout = "cards",
}: {
  locale: Locale
  methods: readonly PaymentMethodInstruction[]
  orderNumber: string
  totalFcfa: number
  /** `list` : lignes séparées par un filet, pour une étape de la chronologie. */
  layout?: "cards" | "list"
}) {
  const t = COPY[locale]
  const [copiedId, setCopiedId] = useState<string | null>(null)

  async function copy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedId(id)
    } catch {
      setCopiedId(null)
    }
  }

  const Heading = layout === "list" ? "h3" : "h2"

  function copyButton(method: PaymentMethodInstruction) {
    const label = copiedId === method.id ? t.copied : t.copy
    return (
      <Button
        aria-label={`${label} : ${t.account[method.id]}`}
        onClick={() => void copy(method.id, method.value)}
        size="touch-sm"
        type="button"
        variant="outline"
      >
        <span aria-live="polite">{label}</span>
      </Button>
    )
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Heading className={layout === "list" ? "text-base font-bold" : "text-lg font-semibold"}>
          {t.title}
        </Heading>
        {methods.some((method) => method.isDemo) && <TransparencyBadge />}
      </div>
      <p className="text-sm text-muted-foreground">
        {t.amount} <PriceFcfa amount={totalFcfa} /> — {t.reference}{" "}
        <strong className="font-mono">{orderNumber}</strong>
      </p>
      {layout === "list" ? (
        <ul className="border-t border-border">
          {methods.map((method) => (
            <li
              className="flex items-center justify-between gap-3 border-b border-border py-2"
              key={method.id}
            >
              <span className="min-w-0 text-sm">
                <span className="block font-semibold">
                  {t.account[method.id]}
                  {method.isDemo ? " (DEMO)" : ""}
                </span>
                <span className="break-all tabular-nums">{method.value}</span>
              </span>
              {copyButton(method)}
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {methods.map((method) => (
            <Card key={method.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  {method.id === "virement" ? t.transfer : method.label}
                </CardTitle>
                <CardDescription>
                  {t.account[method.id]}
                  {method.isDemo ? " (DEMO)" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-2">
                <span className="break-all font-mono text-sm font-semibold tabular-nums">
                  {method.value}
                </span>
                {copyButton(method)}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

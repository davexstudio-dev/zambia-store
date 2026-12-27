"use client"

import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import type { Locale } from "@/lib/i18n/config"
import type { PaymentMethodInstruction } from "@/modules/orders/domain"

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
}: {
  locale: Locale
  methods: readonly PaymentMethodInstruction[]
  orderNumber: string
  totalFcfa: number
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

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-semibold">{t.title}</h2>
        {methods.some((method) => method.isDemo) && <TransparencyBadge />}
      </div>
      <p className="text-sm text-muted-foreground">
        {t.amount} <PriceFcfa amount={totalFcfa} /> — {t.reference}{" "}
        <strong className="font-mono">{orderNumber}</strong>
      </p>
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
              <Button
                className="min-h-11"
                onClick={() => void copy(method.id, method.value)}
                size="sm"
                type="button"
                variant="outline"
              >
                {copiedId === method.id ? t.copied : t.copy}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  )
}

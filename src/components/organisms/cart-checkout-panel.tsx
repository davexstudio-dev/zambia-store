"use client"

import Link from "next/link"
import { useRef, useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import type { Locale } from "@/lib/i18n/config"
import { PAYMENT_INSTRUCTIONS_DEMO } from "@/modules/orders/domain"
import { useCartStore } from "@/stores/cart-store"
import { useOrderVaultStore } from "@/stores/order-vault-store"

type CreatedOrderConfirmation = {
  orderNumber: string
  trackingCode: string
  totalFcfa: number
}

export function CartCheckoutPanel({ locale }: { locale: Locale }) {
  const { items, updateQuantity, removeItem, clear } = useCartStore()
  const saveOrder = useOrderVaultStore((s) => s.saveOrder)

  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [deliveryAddress, setDeliveryAddress] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<CreatedOrderConfirmation | null>(null)
  const idempotencyKeyRef = useRef<string | null>(null)

  const totalFcfa = items.reduce((sum, item) => sum + item.unitPriceFcfa * item.quantity, 0)

  async function handleCopy(id: string, value: string) {
    await navigator.clipboard?.writeText(value).catch(() => undefined)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000)
  }

  async function handleDownloadReceipt() {
    if (!confirmation) return
    const response = await fetch("/api/orders/receipt", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        orderNumber: confirmation.orderNumber,
        trackingCode: confirmation.trackingCode,
      }),
    })
    if (!response.ok) return
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `recu-${confirmation.orderNumber}.pdf`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (items.length === 0) return
    setSubmitting(true)
    setError(null)
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `order-${Date.now()}`
    }
    try {
      const response = await fetch("/rpc/orders/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          json: {
            idempotencyKey: idempotencyKeyRef.current,
            customerName,
            customerPhone,
            deliveryAddress,
            customerEmail: customerEmail.trim() || undefined,
            locale,
            lines: items.map((i) => ({
              productId: i.productId,
              colorLabel: i.colorLabel,
              materialId: i.materialId,
              styleId: i.styleId,
              size: i.size,
              quantity: i.quantity,
            })),
          },
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        json?: { orderNumber?: string; trackingCode?: string; totalFcfa?: number }
      } | null
      if (!response.ok || !body?.json?.orderNumber || !body.json.trackingCode) {
        setError("Impossible de valider la commande. Vérifiez vos informations et réessayez.")
        return
      }
      const created = {
        orderNumber: body.json.orderNumber,
        trackingCode: body.json.trackingCode,
        totalFcfa: body.json.totalFcfa ?? totalFcfa,
      }
      saveOrder({
        orderNumber: created.orderNumber,
        trackingCode: created.trackingCode,
      })
      clear()
      setConfirmation(created)
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmation) {
    return (
      <div className="flex flex-col gap-6">
        <Card className="border-2 border-accent-ink">
          <CardHeader>
            <CardTitle>Commande enregistrée : {confirmation.orderNumber}</CardTitle>
            <CardDescription>
              Aucun paiement n&apos;est débité en ligne ; la validation est manuelle.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="rounded-sm border border-border bg-muted p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Code de suivi (secret, à conserver)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-wider">
                {confirmation.trackingCode}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  className="min-h-11"
                  onClick={() => void handleCopy("code", confirmation.trackingCode)}
                  type="button"
                  variant="outline"
                >
                  {copiedId === "code" ? "Copié !" : "Copier le code"}
                </Button>
                <Button
                  className="min-h-11 bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={() => void handleDownloadReceipt()}
                  type="button"
                >
                  Télécharger le reçu PDF (avec code et instructions)
                </Button>
                <Button
                  className="min-h-11"
                  nativeButton={false}
                  render={<Link href={`/${locale}/suivi?order=${confirmation.orderNumber}`} />}
                  variant="outline"
                >
                  Suivre ma commande
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">Instructions de paiement</h2>
                <TransparencyBadge />
              </div>
              <p className="text-sm text-muted-foreground">
                Montant exact : <PriceFcfa amount={confirmation.totalFcfa} /> — Motif :{" "}
                <strong className="font-mono">{confirmation.orderNumber}</strong>
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {PAYMENT_INSTRUCTIONS_DEMO.map((method) => (
                  <Card key={method.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">{method.label}</CardTitle>
                      <CardDescription>{method.accountLabel}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {method.value}
                      </span>
                      <Button
                        className="min-h-11"
                        onClick={() => void handleCopy(method.id, method.value)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        {copiedId === method.id ? "Copié !" : "Copier"}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Votre panier</CardTitle>
          <CardDescription>
            {items.length === 0 ? "Votre panier est vide." : `${items.length} ligne(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {items.length === 0 ? (
            <Button
              className="min-h-11 w-fit"
              nativeButton={false}
              render={<Link href={`/${locale}/catalogue`} />}
              variant="outline"
            >
              Poursuivre mes achats
            </Button>
          ) : (
            <>
              {items.map((item) => (
                <div
                  className="flex flex-col gap-2 rounded-sm border border-border p-3"
                  key={item.id}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.colorLabel} · {item.size} · {item.materialLabel} · {item.styleLabel}
                      </p>
                    </div>
                    <PriceFcfa amount={item.unitPriceFcfa * item.quantity} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      aria-label={`Quantité ${item.productName}`}
                      className="min-h-11 w-24 text-base tabular-nums"
                      min={1}
                      onChange={(e) =>
                        updateQuantity(item.id, Number.parseInt(e.target.value, 10) || 1)
                      }
                      type="number"
                      value={item.quantity}
                    />
                    <Button
                      className="min-h-11"
                      onClick={() => removeItem(item.id)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Supprimer
                    </Button>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="font-medium">Total estimé</span>
                <span className="text-xl font-bold">
                  <PriceFcfa amount={totalFcfa} />
                </span>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Valider sans compte</CardTitle>
          <CardDescription>
            Le serveur recalcule le total exact. Aucun paiement n&apos;est débité en ligne.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="customer-name">Nom complet</Label>
              <Input
                className="min-h-11 text-base"
                id="customer-name"
                onChange={(e) => setCustomerName(e.target.value)}
                required
                value={customerName}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="customer-phone">Téléphone</Label>
              <Input
                className="min-h-11 text-base"
                id="customer-phone"
                inputMode="tel"
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
                value={customerPhone}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="delivery-address">Adresse ou point de livraison</Label>
              <Input
                className="min-h-11 text-base"
                id="delivery-address"
                onChange={(e) => setDeliveryAddress(e.target.value)}
                required
                value={deliveryAddress}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="customer-email">E-mail (facultatif)</Label>
              <Input
                className="min-h-11 text-base"
                id="customer-email"
                inputMode="email"
                onChange={(e) => setCustomerEmail(e.target.value)}
                type="email"
                value={customerEmail}
              />
            </div>
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            <Button
              className="min-h-11 bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
              disabled={submitting || items.length === 0}
              type="submit"
            >
              {submitting ? "Validation…" : "Commander"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

"use client"

import Link from "next/link"
import { useRef, useState } from "react"

import { Button, buttonVariants } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { OccasionCard } from "@/components/molecules/occasion-card"
import { PaymentInstructions } from "@/components/molecules/payment-instructions"
import type { Locale } from "@/lib/i18n/config"
import { randomKey } from "@/lib/random-key"
import { rpc } from "@/lib/rpc-client"
import { useHydrated } from "@/lib/use-hydrated"
import type { PaymentMethodInstruction } from "@/modules/orders/domain"
import { useCartStore } from "@/stores/cart-store"
import { useOrderVaultStore } from "@/stores/order-vault-store"

const COPY = {
  fr: {
    confirmed: "Commande enregistrée :",
    manual: "Aucun paiement n'est débité en ligne ; la validation est manuelle.",
    codeLabel: "Code de suivi (secret, à conserver)",
    copyCode: "Copier le code",
    copied: "Copié !",
    receipt: "Télécharger le reçu PDF",
    receiptError: "Le reçu n'a pas pu être généré. Réessayez.",
    track: "Suivre ma commande et déposer ma preuve",
    cart: "Votre panier",
    empty: "Votre panier est vide.",
    lines: "ligne(s)",
    shop: "Poursuivre mes achats",
    quantity: "Quantité",
    remove: "Supprimer",
    total: "Total estimé",
    checkout: "Valider sans compte",
    recalculated: "Le serveur recalcule le total exact.",
    name: "Nom complet",
    phone: "Téléphone",
    address: "Adresse ou point de livraison",
    email: "E-mail (facultatif)",
    submit: "Commander",
    submitting: "Validation…",
    error: "Impossible de valider la commande. Vérifiez vos informations et réessayez.",
    rateLimited: "Trop de tentatives. Patientez quelques minutes.",
    unavailable: "Un article n'est plus disponible. Retirez-le puis réessayez.",
  },
  en: {
    confirmed: "Order recorded:",
    manual: "No online payment is charged; validation is manual.",
    codeLabel: "Tracking code (secret, keep it)",
    copyCode: "Copy the code",
    copied: "Copied!",
    receipt: "Download the PDF receipt",
    receiptError: "The receipt could not be generated. Try again.",
    track: "Track my order and send my proof",
    cart: "Your cart",
    empty: "Your cart is empty.",
    lines: "line(s)",
    shop: "Continue shopping",
    quantity: "Quantity",
    remove: "Remove",
    total: "Estimated total",
    checkout: "Guest checkout",
    recalculated: "The server recalculates the exact total.",
    name: "Full name",
    phone: "Phone",
    address: "Delivery address or pickup point",
    email: "Email (optional)",
    submit: "Place order",
    submitting: "Placing order…",
    error: "The order could not be placed. Check your details and try again.",
    rateLimited: "Too many attempts. Wait a few minutes.",
    unavailable: "An item is no longer available. Remove it and try again.",
  },
} satisfies Record<Locale, unknown>

type Confirmation = {
  orderNumber: string
  trackingCode: string
  totalFcfa: number
  paymentMethods: PaymentMethodInstruction[]
}

export function CartCheckoutPanel({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  const hydrated = useHydrated()
  const { items: storedItems, updateQuantity, removeItem, clear } = useCartStore()
  const items = hydrated ? storedItems : []
  const saveOrder = useOrderVaultStore((s) => s.saveOrder)

  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [deliveryAddress, setDeliveryAddress] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [codeCopied, setCodeCopied] = useState(false)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  // One key per distinct request: a retry reuses it, any change to the request renews it.
  const attempt = useRef<{ request: string; key: string } | null>(null)

  const totalFcfa = items.reduce((sum, item) => sum + item.unitPriceFcfa * item.quantity, 0)

  async function downloadReceipt(current: Confirmation) {
    setError(null)
    const response = await fetch("/api/orders/receipt", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        orderNumber: current.orderNumber,
        trackingCode: current.trackingCode,
      }),
    }).catch(() => null)
    if (!response?.ok) {
      setError(t.receiptError)
      return
    }
    const url = URL.createObjectURL(await response.blob())
    const link = document.createElement("a")
    link.href = url
    link.download = `recu-${current.orderNumber}.pdf`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (items.length === 0) return
    setSubmitting(true)
    setError(null)
    const request = {
      customerName,
      customerPhone,
      deliveryAddress,
      customerEmail: customerEmail.trim() || undefined,
      locale,
      lines: items.map((item) => ({
        productId: item.productId,
        ...(item.colorId ? { colorId: item.colorId } : {}),
        materialId: item.materialId,
        styleId: item.styleId,
        size: item.size,
        quantity: item.quantity,
      })),
    }
    const serialized = JSON.stringify(request)
    if (attempt.current?.request !== serialized) {
      attempt.current = { request: serialized, key: randomKey() }
    }
    try {
      const created = await rpc.orders.create({ ...request, idempotencyKey: attempt.current.key })
      if (created.trackingCode) {
        saveOrder({ orderNumber: created.orderNumber, trackingCode: created.trackingCode })
      }
      clear()
      attempt.current = null
      setConfirmation(created)
    } catch (failure) {
      const code = (failure as { code?: string }).code
      setError(
        code === "TOO_MANY_REQUESTS"
          ? t.rateLimited
          : code === "NOT_FOUND"
            ? t.unavailable
            : t.error,
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmation) {
    return (
      <Card className="border-2 border-accent-ink">
        <CardHeader>
          <CardTitle>
            {t.confirmed} {confirmation.orderNumber}
          </CardTitle>
          <CardDescription>{t.manual}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="rounded-sm border border-border bg-muted p-4">
            <p className="text-xs font-medium text-muted-foreground">{t.codeLabel}</p>
            <p className="mt-1 break-all font-mono text-2xl font-bold tracking-wider">
              {confirmation.trackingCode}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                className="min-h-11"
                onClick={() =>
                  void navigator.clipboard
                    ?.writeText(confirmation.trackingCode)
                    .then(() => setCodeCopied(true))
                    .catch(() => setCodeCopied(false))
                }
                type="button"
                variant="outline"
              >
                {codeCopied ? t.copied : t.copyCode}
              </Button>
              <Button
                className="min-h-11"
                onClick={() => void downloadReceipt(confirmation)}
                type="button"
              >
                {t.receipt}
              </Button>
              <Link
                className={buttonVariants({
                  variant: "outline",
                  className: "min-h-11 h-auto whitespace-normal",
                })}
                href={`/${locale}/suivi?order=${confirmation.orderNumber}`}
              >
                {t.track}
              </Link>
            </div>
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <PaymentInstructions
            locale={locale}
            methods={confirmation.paymentMethods}
            orderNumber={confirmation.orderNumber}
            totalFcfa={confirmation.totalFcfa}
          />
          <OccasionCard locale={locale} orderNumber={confirmation.orderNumber} />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t.cart}</CardTitle>
          <CardDescription>
            {items.length === 0 ? t.empty : `${items.length} ${t.lines}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {items.length === 0 ? (
            <Link
              className={buttonVariants({ variant: "outline", className: "min-h-11 w-fit" })}
              href={`/${locale}/catalogue`}
            >
              {t.shop}
            </Link>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Button
                        aria-label={`${locale === "en" ? "Decrease" : "Diminuer"} ${item.productName}`}
                        className="min-h-11 min-w-11 text-lg font-bold"
                        onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        −
                      </Button>
                      <Input
                        aria-label={`${t.quantity} ${item.productName}`}
                        className="min-h-11 w-16 text-center text-base tabular-nums"
                        max={50}
                        min={1}
                        onChange={(e) =>
                          updateQuantity(
                            item.id,
                            Math.min(50, Math.max(1, Number.parseInt(e.target.value, 10) || 1)),
                          )
                        }
                        type="number"
                        value={item.quantity}
                      />
                      <Button
                        aria-label={`${locale === "en" ? "Increase" : "Augmenter"} ${item.productName}`}
                        className="min-h-11 min-w-11 text-lg font-bold"
                        onClick={() => updateQuantity(item.id, Math.min(50, item.quantity + 1))}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        +
                      </Button>
                    </div>
                    <Button
                      className="min-h-11"
                      onClick={() => removeItem(item.id)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      {t.remove}
                    </Button>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="font-medium">{t.total}</span>
                <span className="text-xl font-bold">
                  <PriceFcfa amount={totalFcfa} />
                </span>
              </div>
              <Link
                className={buttonVariants({ variant: "outline", className: "min-h-11 w-fit" })}
                href={`/${locale}/catalogue`}
              >
                {t.shop}
              </Link>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.checkout}</CardTitle>
          <CardDescription>
            {t.recalculated} {t.manual}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="customer-name">{t.name}</Label>
              <Input
                autoComplete="name"
                className="min-h-11 text-base"
                id="customer-name"
                maxLength={120}
                minLength={2}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                value={customerName}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="customer-phone">{t.phone}</Label>
              <Input
                autoComplete="tel"
                className="min-h-11 text-base"
                id="customer-phone"
                inputMode="tel"
                maxLength={40}
                minLength={6}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
                value={customerPhone}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="delivery-address">{t.address}</Label>
              <Input
                autoComplete="street-address"
                className="min-h-11 text-base"
                id="delivery-address"
                maxLength={300}
                minLength={5}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                required
                value={deliveryAddress}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="customer-email">{t.email}</Label>
              <Input
                autoComplete="email"
                className="min-h-11 text-base"
                id="customer-email"
                inputMode="email"
                maxLength={200}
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
              className="min-h-11 font-semibold"
              disabled={submitting || items.length === 0}
              type="submit"
            >
              {submitting ? t.submitting : t.submit}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

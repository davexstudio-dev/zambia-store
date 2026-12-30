"use client"

import { useMutation } from "@tanstack/react-query"
import Link from "next/link"
import { useRef, useState } from "react"

import { Button, buttonVariants } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { OccasionCard } from "@/components/molecules/occasion-card"
import {
  PAYMENT_UNAVAILABLE,
  PaymentInstructions,
} from "@/components/molecules/payment-instructions"
import { CartLines, CartTotal, useCart } from "@/components/organisms/cart-lines"
import type { Locale } from "@/lib/i18n/config"
import { readErrorCode } from "@/lib/orpc-errors"
import { orpc } from "@/lib/query/orpc"
import { randomKey } from "@/lib/random-key"
import { downloadReceipt } from "@/lib/receipt"
import { useCartStore } from "@/stores/cart-store"
import { useOrderVaultStore } from "@/stores/order-vault-store"

const COPY = {
  fr: {
    confirmed: "Commande enregistrée :",
    manual: "Aucun paiement n'est débité en ligne ; la validation est manuelle.",
    paymentLater:
      "Coordonnées de paiement non chargées : ouvrez le suivi de votre commande avec ce code.",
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
    paymentLater: "Payment details did not load: open your order tracking with this code.",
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
}

export function CartCheckoutPanel({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  const { items } = useCart()
  const clear = useCartStore((state) => state.clear)
  const saveOrder = useOrderVaultStore((s) => s.saveOrder)

  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [deliveryAddress, setDeliveryAddress] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const order = useMutation(orpc.orders.create.mutationOptions())
  const submitting = order.isPending
  const [codeCopied, setCodeCopied] = useState(false)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  // Les coordonnées de paiement ne s'obtiennent qu'avec le jeton de la commande.
  const payment = useMutation(orpc.orders.lookup.mutationOptions())
  // One key per distinct request: a retry reuses it, any change to the request renews it.
  const attempt = useRef<{ request: string; key: string } | null>(null)

  async function handleReceipt(current: Confirmation) {
    setError(null)
    if (!(await downloadReceipt(locale, current))) setError(t.receiptError)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (items.length === 0) return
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
      const created = await order.mutateAsync({ ...request, idempotencyKey: attempt.current.key })
      if (created.trackingCode) {
        saveOrder({ orderNumber: created.orderNumber, trackingCode: created.trackingCode })
        payment.mutate({ orderNumber: created.orderNumber, trackingCode: created.trackingCode })
      }
      clear()
      attempt.current = null
      setConfirmation(created)
    } catch (failure) {
      const code = readErrorCode(failure)
      setError(
        code === "RATE_LIMITED" ? t.rateLimited : code === "NOT_FOUND" ? t.unavailable : t.error,
      )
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
                onClick={() => void handleReceipt(confirmation)}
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
          {payment.data && !payment.data.paymentUnavailable && (
            <PaymentInstructions
              locale={locale}
              methods={payment.data.paymentMethods}
              orderNumber={confirmation.orderNumber}
              totalFcfa={confirmation.totalFcfa}
            />
          )}
          {(payment.isError || payment.data?.paymentUnavailable) && (
            <p className="text-sm font-semibold text-destructive" role="alert">
              {payment.isError ? t.paymentLater : PAYMENT_UNAVAILABLE[locale]}
            </p>
          )}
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
              <CartLines locale={locale} />
              <div className="border-t border-border pt-3">
                <CartTotal locale={locale} />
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

      <Card className="scroll-mt-32" id="commande">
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

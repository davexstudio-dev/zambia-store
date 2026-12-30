"use client"

import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  DeliveryTruck01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useMutation } from "@tanstack/react-query"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button, buttonVariants } from "@/components/atoms/button"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { ActionButton } from "@/components/molecules/action-button"
import { FieldError, FormField } from "@/components/molecules/form-field"
import { OrderTimeline } from "@/components/molecules/order-timeline"
import {
  PAYMENT_UNAVAILABLE,
  PaymentInstructions,
} from "@/components/molecules/payment-instructions"
import type { Locale } from "@/lib/i18n/config"
import { readErrorCode } from "@/lib/orpc-errors"
import { orpc } from "@/lib/query/orpc"
import { downloadReceipt } from "@/lib/receipt"
import { useActionStatus } from "@/lib/use-action-status"
import { useHydrated } from "@/lib/use-hydrated"
import { cn } from "@/lib/utils"
import {
  awaitsPayment,
  type PaymentMethodInstruction,
  type PublicOrder,
} from "@/modules/orders/domain"
import { useOrderVaultStore } from "@/stores/order-vault-store"

const ACCEPTED_PROOF = "application/pdf,image/png,image/jpeg,image/webp"
const MAX_PROOF_BYTES = 5 * 1024 * 1024

const COPY = {
  fr: {
    heading: "Suivi de commande",
    lead: "Saisissez votre numéro de commande et votre code de suivi secret.",
    saved: "Commandes mémorisées sur cet appareil",
    forget: "Effacer de cet appareil",
    number: "Numéro de commande",
    code: "Code de suivi",
    view: "Consulter ma commande",
    loading: "Recherche…",
    found: "Trouvée",
    invalid: "Numéro de commande ou code de suivi invalide.",
    rateLimited: "Trop de tentatives. Patientez quelques minutes.",
    order: "Commande",
    refresh: "Actualiser",
    refreshing: "Mise à jour…",
    refreshed: "À jour",
    receipt: "Télécharger le reçu PDF",
    receiptError: "Le reçu n'a pas pu être généré. Réessayez.",
    lastSeen: "Dernier état connu",
    change: "Changer de commande",
    support: "Contacter le SAV pour cette commande",
    summary: {
      proof: "Votre commande attend sa preuve de paiement.",
      rejected: "Votre commande attend une nouvelle preuve.",
      checking: "Votre preuve est en cours de vérification.",
      accepted: "Votre preuve est acceptée, la validation suit.",
      validee: "Votre commande est validée, l'expédition suit.",
      en_suivi: "Votre commande est en route.",
      annulee: "Votre commande est annulée.",
    },
    total: "Total",
    carrier: "Transporteur :",
    noCarrier: "Le transporteur s'affiche ici dès l'expédition.",
    proofTitle: "Preuve de paiement",
    rejectedNote: "Preuve rejetée. Envoyez un nouveau fichier ci-dessous.",
    proofHint: "PDF, PNG, JPEG ou WebP, 5 Mo maximum.",
    proofFile: "Fichier de preuve",
    send: "Envoyer la preuve",
    sending: "Envoi en cours…",
    received: "Reçue",
    sent: "Fichier reçu. Il sera vérifié à la main.",
    chooseFile: "Choisissez un fichier.",
    badFile: "Format refusé ou fichier de plus de 5 Mo.",
    uploadFailed: "L'envoi a échoué. Réessayez.",
    reason: "Motif :",
    status: { recue: "Reçue", validee: "Validée", en_suivi: "En suivi", annulee: "Annulée" },
    proof: { en_attente: "En attente", acceptee: "Acceptée", rejetee: "Rejetée" },
  },
  en: {
    heading: "Order tracking",
    lead: "Enter your order number and your secret tracking code.",
    saved: "Orders remembered on this device",
    forget: "Forget on this device",
    number: "Order number",
    code: "Tracking code",
    view: "View my order",
    loading: "Searching…",
    found: "Found",
    invalid: "Invalid order number or tracking code.",
    rateLimited: "Too many attempts. Wait a few minutes.",
    order: "Order",
    refresh: "Refresh",
    refreshing: "Updating…",
    refreshed: "Up to date",
    receipt: "Download the PDF receipt",
    receiptError: "The receipt could not be generated. Try again.",
    lastSeen: "Last known state",
    change: "Change order",
    support: "Contact support for this order",
    summary: {
      proof: "Your order is waiting for your proof.",
      rejected: "Your order is waiting for a new proof.",
      checking: "Your proof is being checked.",
      accepted: "Your proof is accepted, validation comes next.",
      validee: "Your order is validated, shipping comes next.",
      en_suivi: "Your order is on its way.",
      annulee: "Your order is cancelled.",
    },
    total: "Total",
    carrier: "Carrier:",
    noCarrier: "The carrier appears here once the order ships.",
    proofTitle: "Payment proof",
    rejectedNote: "Proof rejected. Send a new file below.",
    proofHint: "PDF, PNG, JPEG or WebP, 5 MB maximum.",
    proofFile: "Proof file",
    send: "Send proof",
    sending: "Sending…",
    received: "Received",
    sent: "File received. It will be checked by hand.",
    chooseFile: "Choose a file.",
    badFile: "Unsupported format or file larger than 5 MB.",
    uploadFailed: "The upload failed. Try again.",
    reason: "Reason:",
    status: { recue: "Received", validee: "Validated", en_suivi: "Shipping", annulee: "Cancelled" },
    proof: { en_attente: "Pending", acceptee: "Accepted", rejetee: "Rejected" },
  },
} satisfies Record<Locale, unknown>
type Copy = (typeof COPY)[Locale]

const STATUS_ICONS = {
  recue: Clock01Icon,
  validee: CheckmarkCircle02Icon,
  en_suivi: DeliveryTruck01Icon,
  annulee: Cancel01Icon,
  en_attente: Clock01Icon,
  acceptee: CheckmarkCircle02Icon,
  rejetee: Cancel01Icon,
}

type TrackedOrder = PublicOrder & {
  paymentMethods: PaymentMethodInstruction[]
  paymentUnavailable?: boolean
}
type OrderKey = { orderNumber: string; trackingCode: string }

/** Status is always a word and an icon, never a colour alone. */
function StatusBadge({ status, label }: { status: keyof typeof STATUS_ICONS; label: string }) {
  return (
    <Badge className="gap-1" variant="secondary">
      <HugeiconsIcon aria-hidden="true" icon={STATUS_ICONS[status]} strokeWidth={2} />
      {label}
    </Badge>
  )
}

/** The form that held the focus is gone: hand it to its confirmation. */
function focusOnMount(element: HTMLElement | null) {
  element?.focus()
}

function hasProof(order: TrackedOrder, status: TrackedOrder["proofs"][number]["status"]) {
  return order.proofs.some((proof) => proof.status === status)
}

/** The order can still take a proof: none is accepted or waiting for its check. */
function awaitsProof(order: TrackedOrder) {
  return awaitsPayment(order)
}

function summaryKey(order: TrackedOrder): keyof Copy["summary"] {
  if (order.status !== "recue") return order.status
  if (hasProof(order, "acceptee")) return "accepted"
  if (hasProof(order, "en_attente")) return "checking"
  return hasProof(order, "rejetee") ? "rejected" : "proof"
}

function OrderLines({ order, t }: { order: TrackedOrder; t: Copy }) {
  return (
    <ul className="text-sm">
      {order.lines.map((line) => (
        <li
          className="flex justify-between gap-4 border-b border-border py-3"
          key={`${line.productName}-${line.colorLabel}-${line.materialLabel}-${line.styleLabel}-${line.size}`}
        >
          <span className="min-w-0">
            <span className="font-semibold">
              {line.quantity} × {line.productName}
            </span>
            <span className="block text-muted-foreground">
              {line.colorLabel}, {line.size}
            </span>
          </span>
          <PriceFcfa amount={line.lineTotalFcfa} className="shrink-0 font-medium" />
        </li>
      ))}
      <li className="flex justify-between gap-4 pt-3 text-base font-bold">
        <span>{t.total}</span>
        <PriceFcfa amount={order.totalFcfa} />
      </li>
    </ul>
  )
}

function ProofSection({
  order,
  orderKey,
  locale,
  onUpdated,
}: {
  order: TrackedOrder
  orderKey: OrderKey
  locale: Locale
  onUpdated: (order: TrackedOrder) => void
}) {
  const t = COPY[locale]
  const fileInput = useRef<HTMLInputElement>(null)
  const upload = useActionStatus()
  const [error, setError] = useState<string | null>(null)
  const [uploaded, setUploaded] = useState(false)
  const requestUpload = useMutation(orpc.orders.requestProofUpload.mutationOptions())
  const confirmUpload = useMutation(orpc.orders.confirmProofUpload.mutationOptions())
  const reload = useMutation(orpc.orders.lookup.mutationOptions())
  const open = awaitsProof(order)

  function fail(message: string) {
    setError(message)
    upload.set("error")
  }

  async function sendProof(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (upload.locked) return
    setError(null)
    setUploaded(false)
    const file = fileInput.current?.files?.[0]
    if (!file) return fail(t.chooseFile)
    // The server sniffs the stored bytes again; this only avoids a useless upload.
    if (file.size > MAX_PROOF_BYTES || !ACCEPTED_PROOF.split(",").includes(file.type)) {
      return fail(t.badFile)
    }
    upload.set("loading")
    try {
      const target = await requestUpload.mutateAsync(orderKey)
      const response = await fetch(target.uploadUrl, {
        method: "PUT",
        headers: { "content-type": file.type },
        body: file,
      })
      if (!response.ok) throw new Error("upload refused")
      await confirmUpload.mutateAsync({ ...orderKey, objectKey: target.objectKey })
      const updated = await reload.mutateAsync(orderKey)
      await upload.succeed()
      if (fileInput.current) fileInput.current.value = ""
      setUploaded(true)
      onUpdated(updated)
    } catch (failure) {
      const code = readErrorCode(failure)
      fail(
        code === "RATE_LIMITED"
          ? t.rateLimited
          : code === "BAD_REQUEST"
            ? t.badFile
            : t.uploadFailed,
      )
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold">{t.proofTitle}</h3>
      {order.proofs.length > 0 && (
        <ul className="space-y-3 text-sm">
          {order.proofs.map((proof) => (
            <li className="space-y-1" key={proof.id}>
              <div className="flex items-center gap-2">
                <span className="tabular-nums">
                  {new Date(proof.createdAt).toLocaleDateString(locale)}
                </span>
                <StatusBadge label={t.proof[proof.status]} status={proof.status} />
              </div>
              {proof.status === "rejetee" && proof.rejectionReason && (
                <p className="text-destructive">
                  {t.reason} {proof.rejectionReason}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {uploaded && hasProof(order, "en_attente") && (
        <output className="block text-sm font-medium" ref={focusOnMount} tabIndex={-1}>
          {t.sent}
        </output>
      )}
      {open && (
        <form className="space-y-4" noValidate onSubmit={sendProof}>
          {hasProof(order, "rejetee") && <FieldError>{t.rejectedNote}</FieldError>}
          <FormField
            accept={ACCEPTED_PROOF}
            error={error}
            hint={t.proofHint}
            id="proof-file"
            label={t.proofFile}
            ref={fileInput}
            type="file"
          />
          <ActionButton
            className="w-full sm:w-fit"
            errorLabel={t.send}
            idleLabel={t.send}
            loadingLabel={t.sending}
            size="touch"
            status={upload.status}
            successLabel={t.received}
            type="submit"
          />
        </form>
      )}
    </div>
  )
}

/** Suivi en chronologie : chaque étape porte ses détails et l'action qui la fait avancer. */
export function OrderTrackingPanel({
  locale,
  initialOrderNumber = "",
}: {
  locale: Locale
  initialOrderNumber?: string
}) {
  const t = COPY[locale]
  const hydrated = useHydrated()
  const { entries, clearAll, rememberState } = useOrderVaultStore()
  // A lookup carries the secret code: a mutation, so that neither key nor answer is ever cached.
  const consult = useMutation(orpc.orders.lookup.mutationOptions())
  const [receiptError, setReceiptError] = useState(false)
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber)
  const [trackingCode, setTrackingCode] = useState("")
  // The pair that opened the order on screen; the form fields may change afterwards.
  const [opened, setOpened] = useState<{ key: OrderKey; order: TrackedOrder } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const search = useActionStatus()
  const latest = useRef(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const order = opened?.order

  // Search and order replace each other: keep keyboard and screen reader users on the new view.
  const shown = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (shown.current === order?.orderNumber) return
    shown.current = order?.orderNumber
    heading.current?.focus()
  }, [order?.orderNumber])

  async function lookup(key: OrderKey, refresh = false) {
    latest.current += 1
    const request = latest.current
    setError(null)
    search.set("loading")
    try {
      const found = await consult.mutateAsync(key)
      if (request !== latest.current) return
      rememberState(found)
      if (refresh) search.set("success")
      else await search.succeed()
      if (request === latest.current) setOpened({ key, order: found })
    } catch (failure) {
      if (request !== latest.current) return
      setError(readErrorCode(failure) === "RATE_LIMITED" ? t.rateLimited : t.invalid)
      search.set("error")
    }
  }

  async function handleReceipt(key: OrderKey) {
    setReceiptError(false)
    setReceiptError(!(await downloadReceipt(locale, key)))
  }

  function close() {
    setReceiptError(false)
    latest.current += 1
    setOpened(null)
    setError(null)
    search.set("idle")
  }

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-3">
        <h1
          className="text-3xl font-bold tracking-tight text-balance outline-none sm:text-4xl"
          ref={heading}
          tabIndex={-1}
        >
          {order ? t.summary[summaryKey(order)] : t.heading}
        </h1>
        {!order && <p className="text-base">{t.lead}</p>}
      </header>

      {opened && order ? (
        <section className="space-y-3 border-y border-border py-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-base font-bold tabular-nums">
              {t.order} {order.orderNumber}
            </p>
            <StatusBadge label={t.status[order.status]} status={order.status} />
          </div>
          <p className="text-sm">
            {order.customerName}, {order.deliveryAddress}
          </p>
          <div className="flex flex-wrap gap-3">
            <ActionButton
              errorLabel={t.refresh}
              idleLabel={t.refresh}
              loadingLabel={t.refreshing}
              onClick={() => void lookup(opened.key, true)}
              size="touch-sm"
              status={search.status}
              successLabel={t.refreshed}
              type="button"
              variant="outline"
            />
            <Button
              onClick={() => void handleReceipt(opened.key)}
              size="touch-sm"
              type="button"
              variant="outline"
            >
              {t.receipt}
            </Button>
            <Button
              className="px-0 sm:px-4"
              onClick={close}
              size="touch-sm"
              type="button"
              variant="ghost"
            >
              {t.change}
            </Button>
          </div>
          <FieldError>{error ?? (receiptError ? t.receiptError : null)}</FieldError>
        </section>
      ) : (
        <div className="space-y-8">
          {hydrated && entries.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold">{t.saved}</h2>
              <ul className="flex flex-wrap gap-3">
                {entries.map((entry) => (
                  <li className="flex flex-col items-start gap-1" key={entry.orderNumber}>
                    <Button
                      disabled={search.locked}
                      onClick={() => {
                        setOrderNumber(entry.orderNumber)
                        setTrackingCode(entry.trackingCode)
                        void lookup(entry)
                      }}
                      size="touch-sm"
                      type="button"
                      variant="outline"
                    >
                      <span className="tabular-nums">{entry.orderNumber}</span>
                      {entry.savedAt && (
                        <span className="font-normal text-muted-foreground tabular-nums">
                          {new Date(entry.savedAt).toLocaleDateString(locale)}
                        </span>
                      )}
                    </Button>
                    {entry.snapshot && (
                      <p className="text-xs text-muted-foreground">
                        {t.lastSeen} ({new Date(entry.snapshot.seenAt).toLocaleDateString(locale)}):{" "}
                        {t.status[entry.snapshot.status]},{" "}
                        <PriceFcfa amount={entry.snapshot.totalFcfa} />
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              <Button
                className="-ml-4"
                onClick={clearAll}
                size="touch-sm"
                type="button"
                variant="ghost"
              >
                {t.forget}
              </Button>
            </section>
          )}
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (search.locked) return
              void lookup({ orderNumber: orderNumber.trim(), trackingCode: trackingCode.trim() })
            }}
          >
            <FormField
              id="track-order-number"
              label={t.number}
              onValueChange={setOrderNumber}
              placeholder="ZB-2026-0001"
              required
              value={orderNumber}
            />
            <FormField
              id="track-order-code"
              label={t.code}
              onValueChange={setTrackingCode}
              required
              value={trackingCode}
            />
            <div className="space-y-3 sm:col-span-2">
              <FieldError>{error}</FieldError>
              <ActionButton
                className="w-full sm:w-fit"
                errorLabel={t.view}
                idleLabel={t.view}
                loadingLabel={t.loading}
                size="touch"
                status={search.status}
                successLabel={t.found}
                type="submit"
              />
            </div>
          </form>
        </div>
      )}

      {opened && order ? (
        <>
          <OrderTimeline
            hasPendingProof={hasProof(order, "en_attente")}
            locale={locale}
            status={order.status}
          >
            {{
              recue: <OrderLines order={order} t={t} />,
              validee: (order.status !== "annulee" || order.proofs.length > 0) && (
                <div className="space-y-8">
                  {awaitsProof(order) && order.paymentUnavailable && (
                    <p className="text-sm font-semibold text-destructive" role="alert">
                      {PAYMENT_UNAVAILABLE[locale]}
                    </p>
                  )}
                  {awaitsProof(order) && !order.paymentUnavailable && (
                    <PaymentInstructions
                      layout="list"
                      locale={locale}
                      methods={order.paymentMethods}
                      orderNumber={order.orderNumber}
                      totalFcfa={order.totalFcfa}
                    />
                  )}
                  <ProofSection
                    key={order.orderNumber}
                    locale={locale}
                    onUpdated={(updated) => {
                      rememberState(updated)
                      setOpened((current) =>
                        current?.order.orderNumber === updated.orderNumber
                          ? { ...current, order: updated }
                          : current,
                      )
                    }}
                    order={order}
                    orderKey={opened.key}
                  />
                </div>
              ),
              en_suivi: order.carrier ? (
                <p className="text-base">
                  {t.carrier} <strong>{order.carrier}</strong>
                  {order.carrierTrackingNumber ? ` (${order.carrierTrackingNumber})` : ""}
                  {order.shippingNote ? `. ${order.shippingNote}` : ""}
                </p>
              ) : (
                order.status !== "annulee" && (
                  <p className="text-sm text-muted-foreground">{t.noCarrier}</p>
                )
              ),
            }}
          </OrderTimeline>
          <Link
            className={cn(buttonVariants({ variant: "outline", size: "touch-sm" }))}
            href={`/${locale}/sav?order=${encodeURIComponent(order.orderNumber)}`}
          >
            {t.support}
          </Link>
        </>
      ) : (
        <OrderTimeline locale={locale} />
      )}
    </div>
  )
}

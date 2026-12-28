"use client"

import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  DeliveryTruck01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import Link from "next/link"
import { useRef, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button, buttonVariants } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { ActionButton, type ActionButtonStatus } from "@/components/molecules/action-button"
import { OrderTimeline } from "@/components/molecules/order-timeline"
import { PaymentInstructions } from "@/components/molecules/payment-instructions"
import type { Locale } from "@/lib/i18n/config"
import { rpc } from "@/lib/rpc-client"
import { useHydrated } from "@/lib/use-hydrated"
import type { PaymentMethodInstruction, PublicOrder } from "@/modules/orders/domain"
import { useOrderVaultStore } from "@/stores/order-vault-store"

const ACCEPTED_PROOF = "application/pdf,image/png,image/jpeg,image/webp"
const MAX_PROOF_BYTES = 5 * 1024 * 1024

const COPY = {
  fr: {
    saved: "Commandes mémorisées sur cet appareil",
    savedHint: "Coffre local pour retrouver votre suivi.",
    forget: "Effacer de cet appareil",
    search: "Rechercher une commande",
    searchHint: "Saisissez votre numéro de commande et votre code de suivi secret.",
    number: "Numéro de commande",
    code: "Code de suivi",
    view: "Consulter ma commande",
    loading: "Recherche…",
    invalid: "Numéro de commande ou code de suivi invalide.",
    rateLimited: "Trop de tentatives. Patientez quelques minutes.",
    carrier: "Transporteur :",
    total: "Total",
    proofTitle: "Preuve de paiement",
    proofHint: "PDF, PNG, JPEG ou WebP, 5 Mo maximum.",
    proofFile: "Fichier de preuve",
    send: "Envoyer la preuve",
    sending: "Envoi en cours…",
    sent: "Fichier reçu. Il sera vérifié à la main.",
    chooseFile: "Choisissez un fichier.",
    badFile: "Format refusé ou fichier de plus de 5 Mo.",
    uploadFailed: "L'envoi a échoué. Réessayez.",
    reason: "Motif :",
    status: { recue: "Reçue", validee: "Validée", en_suivi: "En suivi", annulee: "Annulée" },
    proof: { en_attente: "En attente", acceptee: "Acceptée", rejetee: "Rejetée" },
  },
  en: {
    saved: "Orders remembered on this device",
    savedHint: "Stored locally so you can find your order again.",
    forget: "Forget on this device",
    search: "Find an order",
    searchHint: "Enter your order number and your secret tracking code.",
    number: "Order number",
    code: "Tracking code",
    view: "View my order",
    loading: "Searching…",
    invalid: "Invalid order number or tracking code.",
    rateLimited: "Too many attempts. Wait a few minutes.",
    carrier: "Carrier:",
    total: "Total",
    proofTitle: "Payment proof",
    proofHint: "PDF, PNG, JPEG or WebP, 5 MB maximum.",
    proofFile: "Proof file",
    send: "Send proof",
    sending: "Sending…",
    sent: "File received. It will be checked by hand.",
    chooseFile: "Choose a file.",
    badFile: "Unsupported format or file larger than 5 MB.",
    uploadFailed: "The upload failed. Try again.",
    reason: "Reason:",
    status: { recue: "Received", validee: "Validated", en_suivi: "Shipping", annulee: "Cancelled" },
    proof: { en_attente: "Pending", acceptee: "Accepted", rejetee: "Rejected" },
  },
} satisfies Record<Locale, unknown>

const STATUS_ICONS = {
  recue: Clock01Icon,
  validee: CheckmarkCircle02Icon,
  en_suivi: DeliveryTruck01Icon,
  annulee: Cancel01Icon,
  en_attente: Clock01Icon,
  acceptee: CheckmarkCircle02Icon,
  rejetee: Cancel01Icon,
}

type TrackedOrder = PublicOrder & { paymentMethods: PaymentMethodInstruction[] }

/** Status is always a word and an icon, never a colour alone. */
function StatusBadge({ status, label }: { status: keyof typeof STATUS_ICONS; label: string }) {
  return (
    <Badge className="gap-1" variant="secondary">
      <HugeiconsIcon aria-hidden="true" icon={STATUS_ICONS[status]} strokeWidth={2} />
      {label}
    </Badge>
  )
}

export function OrderTrackingPanel({
  locale,
  initialOrderNumber = "",
}: {
  locale: Locale
  initialOrderNumber?: string
}) {
  const t = COPY[locale]
  const hydrated = useHydrated()
  const { entries, clearAll } = useOrderVaultStore()
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber)
  const [trackingCode, setTrackingCode] = useState("")
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploaded, setUploaded] = useState(false)
  const [lookupStatus, setLookupStatus] = useState<ActionButtonStatus>("idle")
  const [uploadStatus, setUploadStatus] = useState<ActionButtonStatus>("idle")
  // The pair that opened the order on screen; the form fields may change afterwards.
  const opened = useRef({ orderNumber: "", trackingCode: "" })
  const fileInput = useRef<HTMLInputElement>(null)

  async function lookup(number: string, code: string) {
    setError(null)
    setUploadError(null)
    setUploaded(false)
    setOrder(null)
    setBusy(true)
    setLookupStatus("loading")
    try {
      const found = await rpc.orders.lookup({ orderNumber: number, trackingCode: code })
      opened.current = { orderNumber: number, trackingCode: code }
      setOrder(found)
      setLookupStatus("success")
      window.setTimeout(() => setLookupStatus("idle"), 1200)
    } catch (failure) {
      setError(
        (failure as { code?: string }).code === "TOO_MANY_REQUESTS" ? t.rateLimited : t.invalid,
      )
      setLookupStatus("error")
      window.setTimeout(() => setLookupStatus("idle"), 1800)
    } finally {
      setBusy(false)
    }
  }

  async function sendProof(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setUploadError(null)
    setUploaded(false)
    const file = fileInput.current?.files?.[0]
    if (!file) {
      setUploadError(t.chooseFile)
      setUploadStatus("error")
      window.setTimeout(() => setUploadStatus("idle"), 1600)
      return
    }
    // The server sniffs the stored bytes again; this only avoids a useless upload.
    if (file.size > MAX_PROOF_BYTES || !ACCEPTED_PROOF.split(",").includes(file.type)) {
      setUploadError(t.badFile)
      setUploadStatus("error")
      window.setTimeout(() => setUploadStatus("idle"), 1600)
      return
    }
    setUploading(true)
    setUploadStatus("loading")
    try {
      const target = await rpc.orders.requestProofUpload(opened.current)
      const response = await fetch(target.uploadUrl, {
        method: "PUT",
        headers: { "content-type": file.type },
        body: file,
      })
      if (!response.ok) throw new Error("upload refused")
      await rpc.orders.confirmProofUpload({ ...opened.current, objectKey: target.objectKey })
      setOrder(await rpc.orders.lookup(opened.current))
      setUploaded(true)
      setUploadStatus("success")
      window.setTimeout(() => setUploadStatus("idle"), 1800)
      if (fileInput.current) fileInput.current.value = ""
    } catch (failure) {
      const code = (failure as { code?: string }).code
      setUploadError(
        code === "TOO_MANY_REQUESTS"
          ? t.rateLimited
          : code === "BAD_REQUEST"
            ? t.badFile
            : t.uploadFailed,
      )
      setUploadStatus("error")
      window.setTimeout(() => setUploadStatus("idle"), 1800)
    } finally {
      setUploading(false)
    }
  }

  const awaitsProof =
    order?.status === "recue" &&
    !order.proofs.some((proof) => proof.status === "acceptee" || proof.status === "en_attente")

  return (
    <div className="flex flex-col gap-6">
      {hydrated && entries.length > 0 && (
        <Card className="rounded-none border-2 border-foreground">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">{t.saved}</CardTitle>
              <CardDescription>{t.savedHint}</CardDescription>
            </div>
            <Button
              className="min-h-11"
              onClick={clearAll}
              size="sm"
              type="button"
              variant="outline"
            >
              {t.forget}
            </Button>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {entries.map((entry) => (
              <Button
                className="min-h-11 flex-col items-start gap-0.5 rounded-none border-foreground px-3 py-1.5 text-left transition-[transform,box-shadow,background-color] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--foreground)] motion-reduce:transition-none"
                key={entry.orderNumber}
                onClick={() => {
                  setOrderNumber(entry.orderNumber)
                  setTrackingCode(entry.trackingCode)
                  void lookup(entry.orderNumber, entry.trackingCode)
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                <span className="font-mono font-semibold">{entry.orderNumber}</span>
                {entry.savedAt && (
                  <span className="text-[11px] font-normal text-muted-foreground tabular-nums">
                    {new Date(entry.savedAt).toLocaleDateString(locale)}
                  </span>
                )}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="rounded-none border-2 border-foreground shadow-[4px_4px_0_0_var(--foreground)]">
        <CardHeader>
          <CardTitle>{t.search}</CardTitle>
          <CardDescription>{t.searchHint}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              void lookup(orderNumber.trim(), trackingCode.trim())
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="track-order-number">{t.number}</Label>
              <Input
                className="min-h-11 text-base"
                id="track-order-number"
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="ZB-2026-0001"
                required
                value={orderNumber}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="track-order-code">{t.code}</Label>
              <Input
                autoComplete="off"
                className="min-h-11 text-base"
                id="track-order-code"
                onChange={(e) => setTrackingCode(e.target.value)}
                required
                value={trackingCode}
              />
            </div>
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            <ActionButton
              className="min-h-11 w-fit px-5 font-semibold"
              disabled={busy}
              errorLabel={t.view}
              idleLabel={t.view}
              loadingLabel={t.loading}
              status={lookupStatus}
              successLabel={locale === "en" ? "Loaded" : "Trouvée"}
              type="submit"
            />
          </form>
        </CardContent>
      </Card>

      {order && (
        <Card className="rounded-none border-2 border-foreground shadow-[4px_4px_0_0_var(--foreground)]">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>{order.orderNumber}</CardTitle>
              <CardDescription>
                {order.customerName} — {order.deliveryAddress}
              </CardDescription>
            </div>
            <StatusBadge label={t.status[order.status]} status={order.status} />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {order.proofs.some((proof) => proof.status === "rejetee") && (
              <div
                className="rounded-sm border border-destructive bg-destructive/10 p-3 text-sm text-destructive"
                role="alert"
              >
                <p className="font-semibold">
                  {locale === "en"
                    ? "Rejected upload — please send a new file below."
                    : "Justificatif rejeté — merci de renvoyer un nouveau fichier ci-dessous."}
                </p>
              </div>
            )}
            <OrderTimeline
              hasPendingProof={order.proofs.some((proof) => proof.status === "en_attente")}
              locale={locale}
              status={order.status}
            />
            <div className="flex flex-wrap gap-2">
              <Link
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "min-h-11",
                })}
                href={`/${locale}/sav?order=${encodeURIComponent(order.orderNumber)}`}
              >
                {locale === "en"
                  ? "Contact support for this order"
                  : "Contacter le SAV pour cette commande"}
              </Link>
            </div>
            {order.carrier && (
              <p className="text-sm text-muted-foreground">
                {t.carrier} <strong className="text-foreground">{order.carrier}</strong>
                {order.carrierTrackingNumber ? ` (${order.carrierTrackingNumber})` : ""}
                {order.shippingNote ? ` — ${order.shippingNote}` : ""}
              </p>
            )}
            {order.lines.map((line) => (
              <div
                className="flex items-center justify-between gap-2 border-b border-border pb-2 text-sm"
                key={`${line.productName}-${line.colorLabel}-${line.materialLabel}-${line.styleLabel}-${line.size}`}
              >
                <span>
                  {line.quantity}× {line.productName} ({line.colorLabel}, {line.size})
                </span>
                <PriceFcfa amount={line.lineTotalFcfa} />
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 font-bold">
              <span>{t.total}</span>
              <PriceFcfa amount={order.totalFcfa} />
            </div>

            {awaitsProof && (
              <PaymentInstructions
                locale={locale}
                methods={order.paymentMethods}
                orderNumber={order.orderNumber}
                totalFcfa={order.totalFcfa}
              />
            )}

            <section className="flex flex-col gap-3 border-t border-border pt-4">
              <h2 className="text-lg font-semibold">{t.proofTitle}</h2>
              {order.proofs.map((proof) => (
                <div className="flex flex-col gap-1 text-sm" key={proof.id}>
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
                </div>
              ))}
              {uploaded && <output className="text-sm font-medium">{t.sent}</output>}
              {awaitsProof && (
                <form className="flex flex-col gap-3" noValidate onSubmit={sendProof}>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="proof-file">{t.proofFile}</Label>
                    <Input
                      accept={ACCEPTED_PROOF}
                      aria-describedby="proof-file-hint"
                      className="min-h-11 text-base"
                      id="proof-file"
                      ref={fileInput}
                      type="file"
                    />
                    <p className="text-xs text-muted-foreground" id="proof-file-hint">
                      {t.proofHint}
                    </p>
                  </div>
                  {uploadError && (
                    <p className="text-sm text-destructive" role="alert">
                      {uploadError}
                    </p>
                  )}
                  <ActionButton
                    className="min-h-11 w-fit px-5 font-semibold"
                    disabled={uploading}
                    errorLabel={t.send}
                    idleLabel={t.send}
                    loadingLabel={t.sending}
                    status={uploadStatus}
                    successLabel={locale === "en" ? "Received" : "Reçue"}
                    type="submit"
                  />
                </form>
              )}
            </section>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

"use client"

import { useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { OrderTimeline } from "@/components/molecules/order-timeline"
import type { PublicOrder } from "@/modules/orders/domain"
import { useOrderVaultStore } from "@/stores/order-vault-store"

export function OrderTrackingPanel({ initialOrderNumber = "" }: { initialOrderNumber?: string }) {
  const { entries, clearAll } = useOrderVaultStore()
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber)
  const [trackingCode, setTrackingCode] = useState("")
  const [order, setOrder] = useState<PublicOrder | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function lookup(num: string, code: string) {
    setError(null)
    setOrder(null)
    const response = await fetch("/rpc/orders/lookup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { orderNumber: num, trackingCode: code } }),
    })
    if (!response.ok) {
      setError("Numéro de commande ou code de suivi invalide.")
      return
    }
    const body = (await response.json()) as { json?: PublicOrder }
    setOrder(body.json ?? null)
  }

  return (
    <div className="flex flex-col gap-6">
      {entries.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Commandes mémorisées sur cet appareil</CardTitle>
              <CardDescription>Coffre local pour retrouver votre suivi.</CardDescription>
            </div>
            <Button
              className="min-h-11"
              onClick={clearAll}
              size="sm"
              type="button"
              variant="outline"
            >
              Effacer de cet appareil
            </Button>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {entries.map((entry) => (
              <Button
                className="min-h-11 font-mono"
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
                {entry.orderNumber}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Rechercher une commande</CardTitle>
          <CardDescription>
            Saisissez votre numéro de commande et votre code de suivi secret.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              void lookup(orderNumber, trackingCode)
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="track-order-number">Numéro de commande</Label>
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
              <Label htmlFor="track-order-code">Code de suivi</Label>
              <Input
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
            <Button className="min-h-11 w-fit" type="submit">
              Consulter ma commande
            </Button>
          </form>
        </CardContent>
      </Card>

      {order && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>{order.orderNumber}</CardTitle>
              <CardDescription>
                {order.customerName} — {order.deliveryAddress}
              </CardDescription>
            </div>
            <Badge variant="secondary">{order.status}</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <OrderTimeline
              hasPendingProof={order.proofs.some((p) => p.status === "en_attente")}
              status={order.status}
            />
            {order.carrier && (
              <p className="text-sm text-muted-foreground">
                Transporteur : <strong className="text-foreground">{order.carrier}</strong>
                {order.carrierTrackingNumber ? ` (${order.carrierTrackingNumber})` : ""}
                {order.shippingNote ? ` — ${order.shippingNote}` : ""}
              </p>
            )}
            {order.lines.map((line) => (
              <div
                className="flex items-center justify-between border-b border-border pb-2 text-sm"
                key={`${line.productName}-${line.colorLabel}-${line.materialLabel}-${line.styleLabel}-${line.size}`}
              >
                <span>
                  {line.quantity}× {line.productName} ({line.colorLabel}, {line.size})
                </span>
                <PriceFcfa amount={line.lineTotalFcfa} />
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 font-bold">
              <span>Total</span>
              <PriceFcfa amount={order.totalFcfa} />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

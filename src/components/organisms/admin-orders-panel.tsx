"use client"

import { useCallback, useEffect, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { ORDER_STATUS_LABELS, PROOF_STATUS_LABELS } from "@/components/molecules/admin-labels"
import { rpc } from "@/lib/rpc-client"
import {
  canTransitionOrderStatus,
  type OrderStatus,
  type PublicOrder,
} from "@/modules/orders/domain"

export function AdminOrdersPanel() {
  const [orders, setOrders] = useState<PublicOrder[]>([])
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({})
  const [shipping, setShipping] = useState<
    Record<string, { carrier: string; tracking: string; note: string }>
  >({})
  const [regeneratedCode, setRegeneratedCode] = useState<{
    orderNumber: string
    trackingCode: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/rpc/orders/adminList", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: undefined }),
      })
      if (!response.ok) {
        setError("Impossible de charger les commandes (session ou base non configurée).")
        return
      }
      const data = (await response.json()) as { json?: PublicOrder[] }
      setOrders(data.json ?? [])
    } catch {
      setError("Erreur réseau lors du chargement des commandes.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadOrders()
  }, [loadOrders])

  async function handleReviewProof(proofId: string, decision: "acceptee" | "rejetee") {
    setError(null)
    const response = await fetch("/rpc/orders/adminReviewProof", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        json: {
          proofId,
          decision,
          rejectionReason: decision === "rejetee" ? rejectReasons[proofId] : undefined,
        },
      }),
    })
    if (!response.ok) {
      setError("Impossible de traiter la preuve de paiement.")
      return
    }
    await loadOrders()
  }

  async function handleViewProof(proofId: string) {
    setError(null)
    try {
      const { url } = await rpc.orders.adminProofUrl({ proofId })
      window.open(url, "_blank", "noopener,noreferrer")
    } catch {
      setError("Impossible d'ouvrir la preuve de paiement.")
    }
  }

  async function handleTransition(id: string, status: OrderStatus) {
    setError(null)
    const ship = shipping[id]
    const response = await fetch("/rpc/orders/adminTransition", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        json: {
          id,
          status,
          carrier: status === "en_suivi" ? ship?.carrier : undefined,
          carrierTrackingNumber: status === "en_suivi" ? ship?.tracking : undefined,
          note: ship?.note,
        },
      }),
    })
    if (!response.ok) {
      setError("Transition de commande refusée.")
      return
    }
    await loadOrders()
  }

  async function handleRegenerateCode(id: string) {
    setError(null)
    const response = await fetch("/rpc/orders/adminRegenerateTrackingCode", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { id } }),
    })
    if (!response.ok) {
      setError("Impossible de régénérer le code de suivi.")
      return
    }
    const body = (await response.json()) as {
      json?: { orderNumber: string; trackingCode: string }
    }
    setRegeneratedCode(body.json ?? null)
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {regeneratedCode && (
        <Card className="border-2 border-accent-ink">
          <CardHeader>
            <CardTitle className="text-base">
              Nouveau code de suivi pour {regeneratedCode.orderNumber} (affiché une seule fois)
            </CardTitle>
            <CardDescription className="font-mono text-lg font-bold text-foreground">
              {regeneratedCode.trackingCode}
            </CardDescription>
          </CardHeader>
        </Card>
      )}
      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : orders.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune commande enregistrée.</p>
      ) : (
        orders.map((order) => (
          <Card key={order.id}>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  {order.orderNumber} — {order.customerName}
                </CardTitle>
                <CardDescription>
                  {order.customerPhone} · {order.deliveryAddress} ·{" "}
                  <PriceFcfa amount={order.totalFcfa} />
                </CardDescription>
              </div>
              <Badge variant="secondary">{ORDER_STATUS_LABELS[order.status]}</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {order.proofs.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Preuves de paiement
                  </p>
                  {order.proofs.map((proof) => (
                    <div
                      className="flex flex-col gap-2 rounded-sm border border-border p-3"
                      key={proof.id}
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span>
                          {proof.mimeType} ({Math.ceil(proof.sizeBytes / 1024)} Ko)
                        </span>
                        <Badge variant="secondary">{PROOF_STATUS_LABELS[proof.status]}</Badge>
                      </div>
                      <Button
                        className="min-h-11 w-fit"
                        onClick={() => void handleViewProof(proof.id)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        Voir la preuve
                      </Button>
                      {proof.status === "en_attente" && (
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            aria-label={`Motif de rejet, commande ${order.orderNumber}`}
                            className="min-h-11 max-w-xs text-base"
                            onChange={(e) =>
                              setRejectReasons((prev) => ({ ...prev, [proof.id]: e.target.value }))
                            }
                            placeholder="Motif si rejetée…"
                            value={rejectReasons[proof.id] ?? ""}
                          />
                          <Button
                            className="min-h-11"
                            onClick={() => void handleReviewProof(proof.id, "acceptee")}
                            size="sm"
                            type="button"
                          >
                            Accepter
                          </Button>
                          <Button
                            className="min-h-11"
                            onClick={() => void handleReviewProof(proof.id, "rejetee")}
                            size="sm"
                            type="button"
                            variant="outline"
                          >
                            Rejeter
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {canTransitionOrderStatus(order.status, "en_suivi") && (
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input
                    className="min-h-11 text-base"
                    onChange={(e) =>
                      setShipping((prev) => ({
                        ...prev,
                        [order.id]: {
                          carrier: e.target.value,
                          tracking: prev[order.id]?.tracking ?? "",
                          note: prev[order.id]?.note ?? "",
                        },
                      }))
                    }
                    aria-label={`Transporteur, commande ${order.orderNumber}`}
                    placeholder="Transporteur"
                    value={shipping[order.id]?.carrier ?? ""}
                  />
                  <Input
                    className="min-h-11 text-base"
                    onChange={(e) =>
                      setShipping((prev) => ({
                        ...prev,
                        [order.id]: {
                          carrier: prev[order.id]?.carrier ?? "",
                          tracking: e.target.value,
                          note: prev[order.id]?.note ?? "",
                        },
                      }))
                    }
                    aria-label={`Numéro de suivi, commande ${order.orderNumber}`}
                    placeholder="Numéro de suivi"
                    value={shipping[order.id]?.tracking ?? ""}
                  />
                  <Input
                    className="min-h-11 text-base"
                    onChange={(e) =>
                      setShipping((prev) => ({
                        ...prev,
                        [order.id]: {
                          carrier: prev[order.id]?.carrier ?? "",
                          tracking: prev[order.id]?.tracking ?? "",
                          note: e.target.value,
                        },
                      }))
                    }
                    aria-label={`Remarque, commande ${order.orderNumber}`}
                    placeholder="Remarque"
                    value={shipping[order.id]?.note ?? ""}
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {canTransitionOrderStatus(order.status, "validee") && (
                  <Button
                    className="min-h-11"
                    onClick={() => void handleTransition(order.id, "validee")}
                    size="sm"
                    type="button"
                  >
                    Valider la commande
                  </Button>
                )}
                {canTransitionOrderStatus(order.status, "en_suivi") && (
                  <Button
                    className="min-h-11"
                    onClick={() => void handleTransition(order.id, "en_suivi")}
                    size="sm"
                    type="button"
                  >
                    Passer en suivi
                  </Button>
                )}
                {canTransitionOrderStatus(order.status, "annulee") && (
                  <Button
                    className="min-h-11"
                    onClick={() => void handleTransition(order.id, "annulee")}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Annuler
                  </Button>
                )}
                <Button
                  className="min-h-11"
                  onClick={() => void handleRegenerateCode(order.id)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Régénérer le code de suivi
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}

"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"

import { Badge } from "@/components/atoms/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { QuickActions } from "@/components/molecules/quick-actions"
import { loadErrorMessage } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"

export function AdminDashboardPanel() {
  const summary = useQuery(orpc.dashboard.adminSummary.queryOptions())
  const error = loadErrorMessage(summary.error, "les compteurs", "des compteurs")
  if (error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error}
      </p>
    )
  }
  if (!summary.data) return <p className="text-sm text-muted-foreground">Chargement…</p>

  const { orders, emailMode, ...data } = summary.data
  const counters = [
    { label: "Commandes reçues", value: orders.recue, href: "/admin/commandes" },
    { label: "Commandes validées", value: orders.validee, href: "/admin/commandes" },
    { label: "Commandes en suivi", value: orders.en_suivi, href: "/admin/commandes" },
    { label: "Commandes annulées", value: orders.annulee, href: "/admin/commandes" },
    { label: "Preuves en attente", value: data.pendingProofs, href: "/admin/commandes" },
    { label: "SAV ouverts", value: data.openSav, href: "/admin/sav" },
    { label: "E-mails en échec", value: data.failedEmails, href: "/admin/emails" },
    { label: "E-mails non envoyés", value: data.unsentEmails, href: "/admin/emails" },
  ]

  return (
    <div className="flex flex-col gap-4">
      {data.unreadablePayments > 0 && (
        <p className="text-sm font-semibold text-destructive" role="alert">
          {data.unreadablePayments} coordonnée(s) de paiement illisible(s) : les clientes ne voient
          plus aucune coordonnée.{" "}
          <Link className="underline" href="/admin/parametres">
            Les ressaisir
          </Link>
          .
        </p>
      )}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Envoi des e-mails</CardTitle>
            <CardDescription>
              {emailMode === "sandbox"
                ? "Sandbox : les clientes ne reçoivent rien, seul l'administrateur est notifié."
                : "Live : les messages partent aux clientes et à l'administrateur via Resend."}
            </CardDescription>
          </div>
          <Badge variant="secondary">{emailMode.toUpperCase()}</Badge>
        </CardHeader>
      </Card>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {counters.map((counter) => (
          <li key={counter.label}>
            <Card>
              <CardContent className="py-4">
                <Link className="flex min-h-11 flex-col gap-1" href={counter.href}>
                  <span className="text-sm text-muted-foreground">{counter.label}</span>
                  <span className="text-3xl font-bold tabular-nums">{counter.value}</span>
                </Link>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <QuickActions />
      </div>
    </div>
  )
}

"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { readErrorCode } from "@/lib/orpc-errors"
import { loadErrorMessage } from "@/lib/query/client"
import { orpc } from "@/lib/query/orpc"
import type { AdminPaymentMethod, PaymentMethodId } from "@/modules/payments/domain"

function PaymentRow({ method }: { method: AdminPaymentMethod }) {
  const queryClient = useQueryClient()
  const [value, setValue] = useState("")
  const save = useMutation(orpc.settings.adminPaymentSet.mutationOptions())

  async function submit(id: PaymentMethodId, next: string) {
    try {
      const saved = await save.mutateAsync({ id, value: next })
      queryClient.setQueryData(orpc.settings.adminPaymentList.queryKey(), saved)
      setValue("")
    } catch {
      // Le message d'erreur vient de l'état de la mutation.
    }
  }

  const state = !method.configured
    ? "Non configuré : valeur fictive marquée DÉMO."
    : (method.maskedValue ?? "Illisible avec la clé active : saisissez-la à nouveau.")

  return (
    <form
      aria-label={method.label}
      className="flex flex-col gap-2 border-t border-border pt-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (value.trim()) void submit(method.id, value)
      }}
    >
      <p className="text-sm">
        <span className="font-semibold">{method.label}</span> :{" "}
        <span className="tabular-nums">{state}</span>
      </p>
      <Label htmlFor={`payment-${method.id}`}>Nouvelle valeur, {method.label}</Label>
      <Input
        autoComplete="off"
        className="min-h-11 text-base tabular-nums"
        id={`payment-${method.id}`}
        maxLength={60}
        onChange={(event) => setValue(event.target.value)}
        value={value}
      />
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" disabled={!value.trim() || save.isPending} type="submit">
          Remplacer
        </Button>
        {method.configured && (
          <Button
            className="min-h-11"
            disabled={save.isPending}
            onClick={() => void submit(method.id, "")}
            type="button"
            variant="outline"
          >
            Retirer
          </Button>
        )}
      </div>
      {save.isError && (
        <p className="text-sm text-destructive" role="alert">
          {readErrorCode(save.error) === "BAD_REQUEST"
            ? "Refusé. Numéro : 8 à 15 chiffres ; IBAN : deux lettres, deux chiffres, puis le compte."
            : "Non enregistré (session expirée, trop d'essais, réseau ou serveur). Réessayez."}
        </p>
      )}
    </form>
  )
}

export function AdminPaymentPanel() {
  const list = useQuery(orpc.settings.adminPaymentList.queryOptions())
  const error = loadErrorMessage(list.error, "les paiements", "des paiements")

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Coordonnées de paiement</CardTitle>
        <CardDescription>
          Chiffrées en base et affichées en clair aux seules clientes qui paient. Ici, seuls les
          quatre derniers caractères sont visibles ; chaque changement est journalisé.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex max-w-lg flex-col gap-4">
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        {list.data?.map((method) => (
          <PaymentRow key={method.id} method={method} />
        ))}
      </CardContent>
    </Card>
  )
}

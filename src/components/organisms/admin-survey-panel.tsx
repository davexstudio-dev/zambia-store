"use client"

import { useEffect, useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card"
import { rpc } from "@/lib/rpc-client"
import { SURVEY_OCCASIONS, SURVEY_UNSPECIFIED, type SurveySummary } from "@/modules/survey/domain"

const LABELS = {
  quotidien: "Pour soi",
  cadeau: "Cadeau",
  evenement: "Événement",
  equipe: "Groupe",
  autre: "Autre",
  non_specifie: "Sans occasion",
}

export function AdminSurveyPanel() {
  const [summary, setSummary] = useState<SurveySummary | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    rpc.survey
      .adminSummary()
      .then(setSummary)
      .catch(() => setError(true))
  }, [])

  if (error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Impossible de charger la synthèse.
      </p>
    )
  }
  if (!summary) return <p className="text-sm text-muted-foreground">Chargement…</p>

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{summary.total} réponse(s)</CardTitle>
      </CardHeader>
      <CardContent>
        <table className="w-full max-w-md text-sm">
          <thead>
            <tr className="text-left">
              <th scope="col">Occasion</th>
              <th scope="col">Réponses</th>
            </tr>
          </thead>
          <tbody>
            {[...SURVEY_OCCASIONS, SURVEY_UNSPECIFIED].map((occasion) => (
              <tr className="border-t border-border" key={occasion}>
                <th className="py-2 text-left font-normal" scope="row">
                  {LABELS[occasion]}
                </th>
                <td className="tabular-nums">{summary.byOccasion[occasion]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

"use client"

import { useQuery } from "@tanstack/react-query"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card"
import { orpc } from "@/lib/query/orpc"
import { SURVEY_OCCASIONS, SURVEY_UNSPECIFIED, type SurveySummary } from "@/modules/survey/domain"

const LABELS: Record<keyof SurveySummary["byOccasion"], string> = {
  quotidien: "Pour soi",
  cadeau: "Cadeau",
  evenement: "Événement",
  equipe: "Groupe",
  autre: "Autre",
  non_specifie: "Sans occasion",
}

export function AdminSurveyPanel() {
  const { data: summary, isError: error } = useQuery(orpc.survey.adminSummary.queryOptions())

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

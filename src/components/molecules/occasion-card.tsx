"use client"

import { useMutation } from "@tanstack/react-query"
import { useState } from "react"

import { Button } from "@/components/atoms/button"
import type { Locale } from "@/lib/i18n/config"
import { orpc } from "@/lib/query/orpc"
import { SURVEY_OCCASIONS, type SurveyOccasion } from "@/modules/survey/domain"

const QUESTIONS = [
  {
    name: "preferredCut",
    fr: "Coupe préférée",
    en: "Preferred cut",
    options: [
      { value: "classique", fr: "Classique", en: "Classic" },
      { value: "oversize", fr: "Oversize", en: "Oversize" },
      { value: "polo", fr: "Polo", en: "Polo" },
    ],
  },
  {
    name: "budgetBand",
    fr: "Budget par pièce",
    en: "Budget per piece",
    options: [
      { value: "moins_10000", fr: "Moins de 10 000 FCFA", en: "Under 10,000 FCFA" },
      { value: "10000_15000", fr: "10 000 à 15 000 FCFA", en: "10,000 to 15,000 FCFA" },
      { value: "plus_15000", fr: "Plus de 15 000 FCFA", en: "Over 15,000 FCFA" },
    ],
  },
  {
    name: "discoveryChannel",
    fr: "Comment nous avez-vous connus ?",
    en: "How did you hear about us?",
    options: [
      { value: "reseaux", fr: "Réseaux sociaux", en: "Social media" },
      { value: "proche", fr: "Un proche", en: "A friend" },
      { value: "autre", fr: "Autre", en: "Other" },
    ],
  },
] as const

const COPY = {
  fr: {
    question: "Pour quelle occasion ? (facultatif)",
    usage: "Votre réponse sert à l'étude de consommation, sans votre nom ni vos coordonnées.",
    more: "Trois questions de plus (facultatif)",
    skip: "—",
    error: "Votre réponse n'a pas pu être enregistrée.",
    card: "Votre carte de félicitations",
    download: "Télécharger la carte",
    occasions: {
      quotidien: "Pour moi",
      cadeau: "Un cadeau",
      evenement: "Un événement",
      equipe: "Un groupe",
      autre: "Autre",
    },
  },
  en: {
    question: "What is the occasion? (optional)",
    usage: "Your answer feeds the consumer study, without your name or contact details.",
    more: "Three more questions (optional)",
    skip: "—",
    error: "Your answer could not be saved.",
    card: "Your congratulations card",
    download: "Download the card",
    occasions: {
      quotidien: "For me",
      cadeau: "A gift",
      evenement: "An event",
      equipe: "A group",
      autre: "Other",
    },
  },
}

/** One optional question after ordering; answering it produces the matching card. */
export function OccasionCard({ locale, orderNumber }: { locale: Locale; orderNumber: string }) {
  const t = COPY[locale]
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [chosen, setChosen] = useState<SurveyOccasion | null>(null)
  const [error, setError] = useState(false)
  const survey = useMutation(orpc.survey.submit.mutationOptions())

  async function choose(occasion: SurveyOccasion) {
    setError(false)
    setChosen(occasion)
    try {
      await survey.mutateAsync({ occasion, orderNumber, ...answers })
    } catch {
      setError(true)
    }
  }

  const cardUrl = `/api/og/card?occasion=${chosen}&locale=${locale}`

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-4">
      <h2 className="text-lg font-semibold">{chosen ? t.card : t.question}</h2>
      {chosen ? (
        <>
          {/* biome-ignore lint/performance/noImgElement: generated on demand by next/og */}
          <img
            alt={`${t.card} — ${t.occasions[chosen]}`}
            className="w-full max-w-xl rounded-sm border border-border"
            height={630}
            src={cardUrl}
            width={1200}
          />
          <a
            className="inline-flex min-h-11 w-fit items-center text-sm font-medium underline underline-offset-4"
            download="zambia-store-card.png"
            href={cardUrl}
          >
            {t.download}
          </a>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t.usage}</p>
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
              {t.more}
            </summary>
            <div className="grid gap-3 sm:grid-cols-3">
              {QUESTIONS.map((question) => (
                <label className="flex flex-col gap-1.5 text-sm" key={question.name}>
                  {question[locale]}
                  <select
                    className="min-h-11 rounded-sm border border-input bg-background px-2 text-base"
                    onChange={(event) =>
                      setAnswers((previous) => {
                        const next = { ...previous, [question.name]: event.target.value }
                        if (!event.target.value) delete next[question.name]
                        return next
                      })
                    }
                    value={answers[question.name] ?? ""}
                  >
                    <option value="">{t.skip}</option>
                    {question.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option[locale]}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </details>
          <div className="flex flex-wrap gap-2">
            {SURVEY_OCCASIONS.map((occasion) => (
              <Button
                className="min-h-11"
                key={occasion}
                onClick={() => void choose(occasion)}
                type="button"
                variant="outline"
              >
                {t.occasions[occasion]}
              </Button>
            ))}
          </div>
        </>
      )}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {t.error}
        </p>
      )}
    </section>
  )
}

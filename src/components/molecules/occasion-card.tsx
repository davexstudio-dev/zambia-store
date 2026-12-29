"use client"

import { useState } from "react"

import { Button } from "@/components/atoms/button"
import type { Locale } from "@/lib/i18n/config"
import { rpc } from "@/lib/rpc-client"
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
    study: "Étude de consommation (facultatif)",
    question: "Pour quelle occasion ?",
    send: "Envoyer mes réponses",
    sending: "Envoi…",
    retry: "Réessayer",
    thanks: "Merci, votre réponse est enregistrée.",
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
    study: "Consumer study (optional)",
    question: "What is the occasion?",
    send: "Send my answers",
    sending: "Sending…",
    retry: "Try again",
    thanks: "Thank you, your answer is saved.",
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

/**
 * La carte de félicitations est toujours là : générique, puis aux couleurs de l'occasion choisie.
 * L'étude est envoyée à part ; un échec garde la saisie et propose un nouvel essai.
 */
export function OccasionCard({ locale, orderNumber }: { locale: Locale; orderNumber: string }) {
  const t = COPY[locale]
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [chosen, setChosen] = useState<SurveyOccasion | null>(null)
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")

  async function send() {
    setStatus("sending")
    try {
      await rpc.survey.submit({ orderNumber, ...answers, ...(chosen && { occasion: chosen }) })
      setStatus("sent")
    } catch {
      setStatus("error")
    }
  }

  const cardUrl = `/api/og/card?locale=${locale}${chosen ? `&occasion=${chosen}` : ""}`
  const empty = !chosen && Object.keys(answers).length === 0

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-4">
      <h2 className="text-lg font-semibold">{t.card}</h2>
      {/* biome-ignore lint/performance/noImgElement: generated on demand by next/og */}
      <img
        alt={chosen ? `${t.card} — ${t.occasions[chosen]}` : t.card}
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

      <h3 className="border-t border-border pt-3 text-base font-semibold">{t.study}</h3>
      {status === "sent" ? (
        <p className="text-sm font-medium" role="status">
          {t.thanks}
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t.usage}</p>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">{t.question}</legend>
            <div className="flex flex-wrap gap-2">
              {SURVEY_OCCASIONS.map((occasion) => (
                <Button
                  aria-pressed={occasion === chosen}
                  className="min-h-11"
                  key={occasion}
                  onClick={() => setChosen(occasion === chosen ? null : occasion)}
                  type="button"
                  variant={occasion === chosen ? "selected" : "outline"}
                >
                  {t.occasions[occasion]}
                </Button>
              ))}
            </div>
          </fieldset>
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
          {status === "error" && (
            <p className="text-sm text-destructive" role="alert">
              {t.error}
            </p>
          )}
          <Button
            className="min-h-11 w-fit"
            disabled={empty || status === "sending"}
            onClick={() => void send()}
            type="button"
          >
            {status === "sending" ? t.sending : status === "error" ? t.retry : t.send}
          </Button>
        </>
      )}
    </section>
  )
}

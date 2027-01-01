"use client"

import { useParams } from "next/navigation"

import { ErrorView } from "@/components/organisms/error-view"

export default function LocaleError({ reset }: { error: Error; reset: () => void }) {
  const { locale } = useParams<{ locale: string }>()
  return <ErrorView locale={locale === "en" ? "en" : "fr"} onRetry={reset} />
}

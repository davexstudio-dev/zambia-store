import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import Link from "next/link"

import type { Locale } from "@/lib/i18n/config"

const COPY = {
  fr: { label: "Studio créatif", simulated: "(simulé)" },
  en: { label: "Creative studio", simulated: "(simulated)" },
}

/**
 * Lien vers le studio, pour fond noir (`bg-foreground`). Une vignette de motif annonce la
 * destination ; au survol le motif pivote, le lien s'inverse et la flèche avance.
 */
export function StudioLink({ locale }: { locale: Locale }) {
  const t = COPY[locale]
  const motion =
    "transition-transform duration-[var(--duration-medium)] ease-[var(--ease-smooth-out)] motion-reduce:transition-none"
  return (
    <Link
      className="group/studio inline-flex min-h-12 items-center gap-3 bg-background/10 pr-4 text-base text-background transition-colors duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none"
      href={`/${locale}/studio`}
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center overflow-hidden bg-foreground text-primary ring-1 ring-background/20 ring-inset"
      >
        <svg
          aria-hidden="true"
          className={`size-6 -rotate-12 group-hover/studio:rotate-[78deg] ${motion}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 28 28"
        >
          <path d="M5 1v26M14 1v26M23 1v26M1 5h26M1 14h26M1 23h26" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="font-bold">{t.label}</span> <span>{t.simulated}</span>
      </span>
      <HugeiconsIcon
        aria-hidden="true"
        className={`size-5 shrink-0 group-hover/studio:translate-x-1 ${motion}`}
        icon={ArrowRight01Icon}
        strokeWidth={2}
      />
    </Link>
  )
}

"use client"

import { WifiDisconnected01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import type { Locale } from "@/lib/i18n/config"
import { useNetworkStore } from "@/lib/network-status"

const COPY = {
  fr: { offline: "Hors ligne", lost: "Connexion perdue" },
  en: { offline: "Offline", lost: "Connection lost" },
} satisfies Record<Locale, unknown>

/** Word and icon, never colour alone. The live region stays mounted so changes are read out. */
export function NetworkBadge({ locale }: { locale: Locale }) {
  const { online, lost } = useNetworkStore()
  const label = !online ? COPY[locale].offline : lost ? COPY[locale].lost : null
  return (
    <output className="block">
      {label && (
        <span className="flex items-center justify-center gap-2 bg-foreground px-4 py-1.5 text-sm font-semibold text-background">
          <HugeiconsIcon
            aria-hidden="true"
            className="size-4"
            icon={WifiDisconnected01Icon}
            strokeWidth={2}
          />
          {label}
        </span>
      )}
    </output>
  )
}

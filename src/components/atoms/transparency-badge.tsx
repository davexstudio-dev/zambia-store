import { Tag01Icon, TestTube01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Badge } from "@/components/atoms/badge"

export type TransparencyBadgeProps = {
  /** `demo` = fonction réelle, données fictives. `simulated` = fonction non connectée. */
  mode?: "demo" | "simulated"
}

/**
 * Badges de transparence (GLOSSARY.md). Les deux modes restent visuellement distincts :
 * - DÉMO : contour pointillé, icône étiquette.
 * - SIMULÉ : contour plein, fond discret, icône laboratoire.
 */
export function TransparencyBadge({ mode = "demo" }: TransparencyBadgeProps) {
  if (mode === "simulated") {
    return (
      <Badge variant="secondary">
        <HugeiconsIcon aria-hidden="true" icon={TestTube01Icon} strokeWidth={2} />
        SIMULÉ
      </Badge>
    )
  }

  return (
    <Badge className="border-dashed" variant="outline">
      <HugeiconsIcon aria-hidden="true" icon={Tag01Icon} strokeWidth={2} />
      DÉMO
    </Badge>
  )
}

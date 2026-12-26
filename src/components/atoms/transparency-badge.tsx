import { Tag01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Badge } from "@/components/atoms/badge"

/** Badge DÉMO (GLOSSARY.md) : fonction réelle, données fictives. Contour pointillé, icône étiquette. */
export function TransparencyBadge() {
  return (
    <Badge variant="outline" className="border-dashed">
      <HugeiconsIcon icon={Tag01Icon} strokeWidth={2} aria-hidden="true" />
      DÉMO
    </Badge>
  )
}

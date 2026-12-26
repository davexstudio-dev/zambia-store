import { cn } from "@/lib/utils"

export type ColorSwatchProps = {
  hex: string
  label: string
  size?: "sm" | "md" | "lg"
  selected?: boolean
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<ColorSwatchProps["size"]>, string> = {
  sm: "size-5",
  md: "size-8",
  lg: "size-11",
}

/** Pastille de couleur (atome). La teinte technique est appliquée dynamiquement. */
export function ColorSwatch({
  hex,
  label,
  size = "md",
  selected = false,
  className,
}: ColorSwatchProps) {
  return (
    <span
      aria-label={label}
      className={cn(
        "inline-block shrink-0 rounded-sm border border-border",
        selected && "ring-2 ring-ring ring-offset-2 ring-offset-background",
        SIZE_CLASSES[size],
        className,
      )}
      role="img"
      style={{ backgroundColor: hex }}
      title={label}
    />
  )
}

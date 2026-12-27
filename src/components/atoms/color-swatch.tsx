import { cn } from "@/lib/utils"

export type ColorSwatchProps = {
  hex: string
  label: string
  size?: "sm" | "md" | "lg"
  selected?: boolean
  /** The adjacent text already names the colour: hide the swatch from assistive technology. */
  decorative?: boolean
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
  decorative = false,
  className,
}: ColorSwatchProps) {
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the label is only set together with role="img"
    <span
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : label}
      className={cn(
        "inline-block shrink-0 rounded-sm border border-border",
        selected && "ring-2 ring-ring ring-offset-2 ring-offset-background",
        SIZE_CLASSES[size],
        className,
      )}
      role={decorative ? undefined : "img"}
      style={{ backgroundColor: hex }}
      title={label}
    />
  )
}

"use client"

import { ColorSwatch } from "@/components/atoms/color-swatch"
import { cn } from "@/lib/utils"
import type { PublicColor } from "@/modules/colors/domain"

export type ColorPickerProps = {
  colors: readonly PublicColor[]
  value: string | null
  onChange: (colorId: string) => void
  label?: string
  locale?: "fr" | "en"
  className?: string
}

/** Sélecteur de couleur avec appellation commerciale validée (molécule). */
export function ColorPicker({
  colors,
  value,
  onChange,
  locale = "fr",
  label = locale === "en" ? "Colour" : "Couleur",
  className,
}: ColorPickerProps) {
  if (colors.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {locale === "en"
          ? "No validated colour is available in this language."
          : "Aucune couleur validée disponible dans cette langue."}
      </p>
    )
  }

  return (
    <fieldset className={cn("flex flex-col gap-2", className)}>
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((color) => {
          const selected = color.id === value
          return (
            <button
              aria-pressed={selected}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-sm border border-border bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected && "border-2 border-accent-ink bg-accent text-accent-foreground",
              )}
              key={color.id}
              onClick={() => onChange(color.id)}
              type="button"
            >
              <ColorSwatch
                decorative
                hex={color.hex}
                label={color.label}
                selected={selected}
                size="sm"
              />
              <span>{color.label}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

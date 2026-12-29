import { cn } from "@/lib/utils"

/** Tracé du Z de la marque, partagé par le logo et le grand motif de la page de connexion. */
export const BRAND_MARK_PATH = "M6.5 7.5 H17.5 L7.5 16.5 H17.5"

/** Mot-symbole texte. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="font-heading font-extrabold tracking-tight">ZAMBIA STORE</span>
    </span>
  )
}

/** Logo du projet : le Z jaune-vert sur carré noir, suivi du nom (DESIGN.md section 3). */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-bold tracking-tight whitespace-nowrap text-accent-ink sm:gap-2 sm:text-base",
        className,
      )}
      data-slot="brand-logo"
    >
      <svg aria-hidden="true" className="size-5 shrink-0" fill="none" viewBox="0 0 24 24">
        <rect className="fill-foreground" height="22" rx="2" width="22" x="1" y="1" />
        <path
          className="stroke-primary"
          d={BRAND_MARK_PATH}
          strokeLinecap="square"
          strokeWidth="2.4"
        />
      </svg>
      <span>ZAMBIA STORE</span>
    </span>
  )
}

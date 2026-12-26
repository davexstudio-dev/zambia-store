import type { ReactNode } from "react"

/** Gabarit de la page de démonstration : en-tête et contenu (thème clair unique, voir DESIGN.md). */
export function DesignSystemTemplate({ children }: { children: ReactNode }) {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <header className="mx-auto max-w-5xl p-6">
        <h1 className="text-2xl font-bold">Design system ZAMBIA STORE</h1>
        <p className="text-muted-foreground text-sm">
          Jetons et atomes du site, avec leurs variantes. Thème clair unique.
        </p>
      </header>
      <main className="mx-auto flex max-w-5xl flex-col gap-8 p-6 pt-0">{children}</main>
    </div>
  )
}

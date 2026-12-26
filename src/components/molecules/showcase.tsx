"use client"

import { createContext, type ReactNode, useContext } from "react"

import { Badge } from "@/components/atoms/badge"
import { Separator } from "@/components/atoms/separator"

type ShowcaseContextValue = { name: string }

const ShowcaseContext = createContext<ShowcaseContextValue | null>(null)

function useShowcase() {
  const context = useContext(ShowcaseContext)
  if (!context) throw new Error("Showcase.* doit être utilisé dans <Showcase>")
  return context
}

/** Composant composé : <Showcase name="Button"><Showcase.Description/><Showcase.Preview/></Showcase> */
function Showcase({ name, children }: { name: string; children: ReactNode }) {
  return (
    <ShowcaseContext.Provider value={{ name }}>
      <section aria-labelledby={`sc-${name}`} className="flex flex-col gap-3">
        {children}
      </section>
    </ShowcaseContext.Provider>
  )
}

function Title({ level = "atome" }: { level?: string }) {
  const { name } = useShowcase()
  return (
    <div className="flex items-center gap-2">
      <h3 id={`sc-${name}`} className="text-base font-semibold">
        {name}
      </h3>
      <Badge variant="outline">{level}</Badge>
    </div>
  )
}

function Description({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground text-sm">{children}</p>
}

function Preview({ children }: { children: ReactNode }) {
  return (
    <div className="bg-card text-card-foreground flex flex-wrap items-center gap-3 border p-4">
      {children}
    </div>
  )
}

function End() {
  return <Separator className="mt-3" />
}

Showcase.Title = Title
Showcase.Description = Description
Showcase.Preview = Preview
Showcase.End = End

export { Showcase }

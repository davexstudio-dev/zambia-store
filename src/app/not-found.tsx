import { Suspense } from "react"

import { NotFoundView } from "@/components/organisms/not-found-view"
import { htmlClassName } from "./fonts"
import "./globals.css"

export default function RootNotFound() {
  return (
    <html className={htmlClassName} lang="fr">
      <body className="flex min-h-screen flex-col justify-center bg-background px-4 text-foreground sm:px-6">
        <main className="mx-auto w-full max-w-6xl">
          <Suspense fallback={null}>
            <NotFoundView />
          </Suspense>
        </main>
      </body>
    </html>
  )
}

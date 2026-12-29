import { QueryProvider } from "@/components/templates/query-provider"
import { htmlClassName } from "../fonts"
import "../globals.css"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={htmlClassName} lang="fr">
      <body className="flex min-h-full flex-col">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  )
}

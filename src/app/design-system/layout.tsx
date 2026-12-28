import { htmlClassName } from "../fonts"
import "../globals.css"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={htmlClassName} lang="fr">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  )
}

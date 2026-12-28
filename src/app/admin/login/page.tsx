import type { Metadata } from "next"
import Link from "next/link"

import { AdminLoginForm } from "@/components/organisms/admin-login-form"

export const metadata: Metadata = {
  title: "Connexion — Administration",
  robots: { index: false, follow: false },
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/40 p-4">
      <div className="flex items-center gap-2 text-lg font-bold tracking-tight text-accent-ink">
        <svg aria-hidden="true" className="size-6 shrink-0" fill="none" viewBox="0 0 24 24">
          <rect className="fill-foreground" height="22" rx="2" width="22" x="1" y="1" />
          <path
            className="stroke-primary"
            d="M6.5 7.5 H17.5 L7.5 16.5 H17.5"
            strokeLinecap="square"
            strokeWidth="2.4"
          />
        </svg>
        <span>ZAMBIA STORE</span>
      </div>

      <AdminLoginForm />

      <Link
        className="text-xs font-medium text-accent-ink underline underline-offset-4 transition-opacity duration-[var(--duration-quick)] hover:opacity-70"
        href="/fr"
      >
        ← Retour à la boutique
      </Link>
    </main>
  )
}

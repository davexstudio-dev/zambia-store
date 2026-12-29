import { ArrowLeft01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { Metadata } from "next"
import Link from "next/link"

import { AdminLoginForm } from "@/components/organisms/admin-login-form"

export const metadata: Metadata = {
  title: "Connexion — Administration",
  robots: { index: false, follow: false },
}

/** Tracé du Z de la marque, partagé par le sigle et le grand motif du panneau. */
const MARK_PATH = "M6.5 7.5 H17.5 L7.5 16.5 H17.5"

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-screen grid-rows-[auto_1fr] bg-background lg:grid-cols-2 lg:grid-rows-1">
      <div className="relative flex min-h-40 flex-col justify-between overflow-hidden bg-foreground p-4 text-background sm:p-6 lg:p-10">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 bottom-0 h-36 text-primary lg:inset-x-0 lg:top-1/2 lg:mx-auto lg:h-96 lg:-translate-y-1/2"
          fill="none"
          viewBox="5 6 14 12"
        >
          <path d={MARK_PATH} stroke="currentColor" strokeLinecap="square" strokeWidth="2.4" />
        </svg>
        <p className="relative text-lg font-bold tracking-tight">ZAMBIA STORE</p>
        <Link
          className="relative -ml-2 inline-flex min-h-11 w-fit items-center gap-2 px-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
          href="/fr"
        >
          <HugeiconsIcon
            aria-hidden="true"
            className="size-5"
            icon={ArrowLeft01Icon}
            strokeWidth={2}
          />
          Retour à la boutique
        </Link>
      </div>
      <div className="flex justify-center px-4 py-10 sm:px-6 lg:items-center">
        <AdminLoginForm />
      </div>
    </main>
  )
}

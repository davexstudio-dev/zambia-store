import type { Metadata } from "next"

import { AdminLoginForm } from "@/components/organisms/admin-login-form"

export const metadata: Metadata = {
  title: "Connexion — Administration",
  robots: { index: false, follow: false },
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <AdminLoginForm />
    </main>
  )
}

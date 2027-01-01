import type { Metadata } from "next"

import { BrandLogo } from "@/components/molecules/brand"
import { ResetPasswordForm } from "@/components/organisms/reset-password-form"

export const metadata: Metadata = {
  title: "Nouveau mot de passe — Administration",
  robots: { index: false, follow: false },
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen flex-col items-center gap-10 bg-background px-4 py-10 sm:px-6 lg:justify-center">
      <BrandLogo />
      <ResetPasswordForm />
    </main>
  )
}

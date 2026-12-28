import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { DesignSystemContent } from "@/components/organisms/design-system-content"
import { isDesignSystemEnabled } from "@/lib/design-system-access"

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
}

async function DesignSystemGate() {
  await connection()
  if (!isDesignSystemEnabled()) {
    notFound()
  }
  return <DesignSystemContent />
}

export default function DesignSystemPage() {
  return (
    <Suspense fallback={null}>
      <DesignSystemGate />
    </Suspense>
  )
}

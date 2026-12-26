import type { Metadata } from "next"

import { DesignSystemContent } from "@/components/organisms/design-system-content"

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
}

export default function DesignSystemPage() {
  return <DesignSystemContent />
}

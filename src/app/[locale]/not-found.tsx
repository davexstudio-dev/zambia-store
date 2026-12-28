import { Suspense } from "react"

import { NotFoundView } from "@/components/organisms/not-found-view"

export default function LocaleNotFound() {
  return (
    <Suspense fallback={null}>
      <NotFoundView />
    </Suspense>
  )
}

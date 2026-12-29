import { QueryClientProvider } from "@tanstack/react-query"
import { render as baseRender, type RenderOptions } from "@testing-library/react"

import { makeQueryClient } from "@/lib/query/client"

export { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react"

/** Each render gets its own query cache, as each visit does. */
export function render(ui: React.ReactElement, options?: RenderOptions) {
  const client = makeQueryClient()
  return baseRender(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
    ...options,
  })
}

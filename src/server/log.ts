/**
 * Error messages can carry bound query parameters (names, addresses, phone numbers):
 * only the class and the code reach the logs.
 */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return "UnknownError"
  const cause = error.cause instanceof Error ? ` <- ${describeError(error.cause)}` : ""
  const code = (error as { code?: unknown }).code
  return `${error.constructor.name}${typeof code === "string" ? ` [${code}]` : ""}${cause}`
}

export function logError(scope: string, error: unknown): void {
  console.error(`[${scope}]`, describeError(error))
}

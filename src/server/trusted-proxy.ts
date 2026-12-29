/**
 * Which forwarding headers can be believed. A client writes any header it likes: only a proxy
 * known to overwrite them makes them worth reading.
 */
export type ProxyTrust = "vercel" | "proxy" | "none"

/** Vercel announces itself; any other reverse proxy is declared with `TRUSTED_PROXY=1`. */
export function proxyTrust(env: Record<string, string | undefined> = process.env): ProxyTrust {
  if (env.VERCEL === "1") return "vercel"
  return env.TRUSTED_PROXY === "1" ? "proxy" : "none"
}

export function forwardedValues(headers: Headers, name: string): string[] {
  return (headers.get(name) ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
}

import { varlockNextConfigPlugin } from "@varlock/nextjs-integration/plugin"
import type { NextConfig } from "next"

const withVarlock = varlockNextConfigPlugin()

/**
 * Next inlines its bootstrap scripts, and a per-request nonce would forbid prerendering, hence
 * `unsafe-inline` (exception recorded in ADR 0008). Inline event handlers stay refused.
 * Everything else is same-origin, plus Supabase for the proof upload.
 */
function contentSecurityPolicy() {
  const dev = process.env.NODE_ENV === "development"
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseOrigin = supabase && URL.canParse(supabase) ? [new URL(supabase).origin] : []
  const directives = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    "script-src-attr": ["'none'"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...supabaseOrigin, ...(dev ? ["ws:"] : [])],
    "worker-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  }
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ")
}

const nextConfig: NextConfig = {
  /* config options here */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy() },
          // Browsers ignore it over plain HTTP, so local runs are unaffected.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
    ]
  },
  // The receipt reads its fonts from disk, so they must ship with the function.
  outputFileTracingIncludes: { "/api/orders/receipt": ["./assets/fonts/**"] },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default withVarlock(nextConfig)

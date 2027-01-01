import { type NextRequest, NextResponse } from "next/server"

import { isDesignSystemEnabled } from "@/lib/design-system-access"
import { isLocale, negotiateLocale } from "@/lib/i18n/config"

const SKIP_PREFIXES = ["/api", "/rpc", "/_next", "/design-system", "/favicon.ico"]

function hasSupabaseSessionCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"))
}

/**
 * Proxy Next.js 16 :
 * 1. Vérification optimiste sur `/admin` (hors `/admin/login`) : redirige vers `/admin/login`
 *    sans cookie de session Supabase. L'autorisation réelle reste côté serveur dans oRPC.
 * 2. Négociation de langue (`fr` / `en`) pour les routes publiques sans préfixe de locale.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === "/design-system" || pathname.startsWith("/design-system/")) {
    if (!isDesignSystemEnabled()) {
      const notFoundUrl = request.nextUrl.clone()
      notFoundUrl.pathname = "/_not-found"
      notFoundUrl.search = ""
      return NextResponse.rewrite(notFoundUrl, { status: 404 })
    }
    return NextResponse.next()
  }

  if (pathname.startsWith("/admin")) {
    // Le lien de réinitialisation arrive sans session : le serveur vérifie son jeton.
    if (
      pathname === "/admin/login" ||
      pathname.startsWith("/admin/login/") ||
      pathname === "/admin/reinitialiser-mot-de-passe"
    ) {
      return NextResponse.next()
    }
    if (!hasSupabaseSessionCookie(request)) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = "/admin/login"
      loginUrl.search = ""
      return NextResponse.redirect(loginUrl)
    }
    return NextResponse.next()
  }

  if (SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix)) || pathname.includes(".")) {
    return NextResponse.next()
  }

  const firstSegment = pathname.split("/")[1]
  if (isLocale(firstSegment)) {
    return NextResponse.next()
  }

  const remembered = request.cookies.get("zambia-locale")?.value
  const locale = isLocale(remembered)
    ? remembered
    : negotiateLocale(request.headers.get("accept-language"))
  const localizedUrl = request.nextUrl.clone()
  localizedUrl.pathname = pathname === "/" ? `/${locale}` : `/${locale}${pathname}`
  return NextResponse.redirect(localizedUrl)
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}

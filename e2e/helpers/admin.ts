import { randomUUID } from "node:crypto"
import { expect, type Page } from "@playwright/test"

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
export const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""
export const adminEmail = process.env.ADMIN_EMAIL ?? ""
export const adminPassword = "Local-test-only-password-1"
export const hasLocalSupabase =
  /^http:\/\/127\.0\.0\.1:/.test(supabaseUrl) && !!serviceRoleKey && !!adminEmail

/** Each page is its own visitor, so one test cannot exhaust another's rate limit. */
export async function asNewVisitor(page: Page, visitorId: string = randomUUID()) {
  await page.route(/^http:\/\/127\.0\.0\.1:3102\//, (route) =>
    route.continue({ headers: { ...route.request().headers(), "x-real-ip": visitorId } }),
  )
}

async function adminUserExists(): Promise<boolean> {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&per_page=100`, {
    headers: {
      apikey: serviceRoleKey,
      authorization: `Bearer ${serviceRoleKey}`,
    },
  })
  if (!res.ok) return false
  const data = (await res.json()) as { users?: Array<{ email?: string }> }
  return (
    data.users?.some((u) => u.email?.toLowerCase() === adminEmail.trim().toLowerCase()) ?? false
  )
}

/** Ensures the local Supabase admin user exists, safely handling parallel Playwright workers. */
export async function ensureAdminUser() {
  if (!hasLocalSupabase) return
  if (await adminUserExists()) return

  const response = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      authorization: `Bearer ${serviceRoleKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ email: adminEmail, password: adminPassword, email_confirm: true }),
  })

  if ([200, 422].includes(response.status)) return
  // Parallel workers may race on creation; verify the user is now present before failing.
  if (await adminUserExists()) return
  expect([200, 422]).toContain(response.status)
}

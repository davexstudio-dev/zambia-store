import { redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { isAdminSession } from "@/server/auth/guard"
import { createSupabaseAuthPort } from "@/server/auth/supabase"
import { readServerConfig } from "@/server/config"

/**
 * Real check behind the optimistic cookie test of `proxy.ts`: a forged or expired cookie gets
 * the redirect, never the administration markup. `/admin/login` sits outside this group.
 */
async function AdminGate({ children }: { children: React.ReactNode }) {
  await connection()
  if (!(await isAdminSession(createSupabaseAuthPort(), readServerConfig().adminEmail))) {
    redirect("/admin/login")
  }
  return children
}

export default function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-muted-foreground">Chargement…</p>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  )
}

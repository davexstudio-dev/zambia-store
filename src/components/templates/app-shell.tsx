import { SidebarInset, SidebarProvider } from "@/components/atoms/sidebar"
import { AppHeader } from "@/components/organisms/app-header"
import { AppSidebar } from "@/components/organisms/app-sidebar"

export function AppShell({
  children,
  pathname = "#/dashboard",
}: {
  children: React.ReactNode
  pathname?: string
}) {
  return (
    <SidebarProvider>
      <AppSidebar pathname={pathname} />
      <SidebarInset className="p-4 md:p-6">
        <AppHeader pathname={pathname} />
        <div className="flex flex-1 flex-col gap-4">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}

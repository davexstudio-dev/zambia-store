"use client"

import { Notification03Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/atoms/button"
import { Separator } from "@/components/atoms/separator"
import { AppBreadcrumbs } from "@/components/molecules/app-breadcrumbs"
import { CustomSidebarTrigger } from "@/components/molecules/custom-sidebar-trigger"
import { NavUser } from "@/components/molecules/nav-user"
import { navLinks } from "@/config/admin-nav"
import { cn } from "@/lib/utils"

export function AppHeader({ pathname }: { pathname?: string }) {
  const activeItem = navLinks.find((item) => item.path === pathname)
  return (
    <header className={cn("mb-6 flex items-center justify-between gap-2 px-4 md:px-2")}>
      <div className="flex items-center gap-3">
        <CustomSidebarTrigger />
        <Separator
          className="mr-2 h-4 data-[orientation=vertical]:self-center"
          orientation="vertical"
        />
        <AppBreadcrumbs page={activeItem} />
      </div>
      <div className="flex items-center gap-3">
        <Button aria-label="Notifications" size="icon" variant="ghost">
          <HugeiconsIcon aria-hidden="true" icon={Notification03Icon} strokeWidth={2} />
        </Button>
        <Separator className="h-4 data-[orientation=vertical]:self-center" orientation="vertical" />
        <NavUser />
      </div>
    </header>
  )
}

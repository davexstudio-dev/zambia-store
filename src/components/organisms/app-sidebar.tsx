"use client"

import { PlusSignIcon, SearchIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/atoms/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/atoms/sidebar"
import { Brand } from "@/components/molecules/brand"
import { NavGroup } from "@/components/molecules/nav-group"
import { footerNavLinks, navGroups } from "@/config/admin-nav"

export function AppSidebar({ pathname }: { pathname?: string }) {
  return (
    <Sidebar collapsible="icon" variant="floating">
      <SidebarHeader className="h-14 justify-center">
        <SidebarMenuButton render={<a aria-label="Accueil administration" href="/admin" />}>
          <Brand />
        </SidebarMenuButton>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenuItem className="flex items-center gap-2">
            <SidebarMenuButton
              className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
              tooltip="Ajouter un produit"
            >
              <HugeiconsIcon aria-hidden="true" icon={PlusSignIcon} strokeWidth={2} />
              <span>Ajouter un produit</span>
            </SidebarMenuButton>
            <Button
              aria-label="Rechercher une commande"
              className="size-8 shrink-0 group-data-[collapsible=icon]:opacity-0"
              size="icon"
              variant="outline"
            >
              <HugeiconsIcon aria-hidden="true" icon={SearchIcon} strokeWidth={2} />
              <span className="sr-only">Rechercher une commande</span>
            </Button>
          </SidebarMenuItem>
        </SidebarGroup>
        {navGroups.map((group) => (
          <NavGroup key={group.label} {...group} pathname={pathname} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu className="mt-2">
          {footerNavLinks.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                className="text-muted-foreground"
                isActive={item.path === pathname}
                size="sm"
                render={<a href={item.path} />}
              >
                {item.icon}
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

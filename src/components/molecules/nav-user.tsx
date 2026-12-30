"use client"

import { Logout02Icon, Settings01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { Avatar, AvatarFallback } from "@/components/atoms/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/atoms/dropdown-menu"
import { orpc } from "@/lib/query/orpc"

/** Administrateur unique (Supabase Auth, ADMIN_EMAIL). */
export function NavUser() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const logout = useMutation(orpc.auth.logout.mutationOptions())

  async function handleLogout() {
    await logout.mutateAsync(undefined).catch(() => undefined)
    // The next person on this device must find nothing of the back office.
    queryClient.clear()
    router.push("/admin/login")
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menu administrateur"
        render={
          <button
            className="inline-flex size-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            type="button"
          />
        }
      >
        <Avatar className="size-8">
          <AvatarFallback>AD</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="pointer-events-none font-medium text-foreground">
            Administrateur
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>
            <HugeiconsIcon aria-hidden="true" icon={Settings01Icon} strokeWidth={2} />
            Paramètres
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={handleLogout} variant="destructive">
            <HugeiconsIcon aria-hidden="true" icon={Logout02Icon} strokeWidth={2} />
            Se déconnecter
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

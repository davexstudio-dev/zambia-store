import {
  Analytics02Icon,
  DashboardSquare01Icon,
  File02Icon,
  HelpCircleIcon,
  Settings01Icon,
  ShoppingCart01Icon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { ReactNode } from "react"

export type SidebarNavItem = {
  title: string
  path?: string
  icon?: ReactNode
  subItems?: SidebarNavItem[]
}

export type SidebarNavGroup = {
  label: string
  items: SidebarNavItem[]
}

/** Liens "#" : pages d'administration pas encore construites (voir spec administration). */
export const navGroups: SidebarNavGroup[] = [
  {
    label: "Vue d'ensemble",
    items: [
      {
        title: "Tableau de bord",
        path: "/admin",
        icon: <HugeiconsIcon icon={DashboardSquare01Icon} strokeWidth={2} />,
      },
      {
        title: "Ventes",
        path: "#",
        icon: <HugeiconsIcon icon={Analytics02Icon} strokeWidth={2} />,
      },
    ],
  },
  {
    label: "Boutique",
    items: [
      {
        title: "Commandes",
        path: "#",
        icon: <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} />,
        subItems: [
          { title: "Reçues", path: "#" },
          { title: "Validées", path: "#" },
          { title: "En suivi", path: "#" },
          { title: "Annulées", path: "#" },
        ],
      },
      {
        title: "Produits",
        path: "/admin/produits",
        icon: <HugeiconsIcon icon={File02Icon} strokeWidth={2} />,
      },
      {
        title: "Couleurs",
        path: "/admin/couleurs",
        icon: <HugeiconsIcon icon={File02Icon} strokeWidth={2} />,
      },
      {
        title: "Demandes SAV",
        path: "/admin/sav",
        icon: <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} />,
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        title: "Paramètres",
        path: "#",
        icon: <HugeiconsIcon icon={Settings01Icon} strokeWidth={2} />,
      },
    ],
  },
]

export const footerNavLinks: SidebarNavItem[] = [
  {
    title: "Aide",
    path: "#",
    icon: <HugeiconsIcon icon={HelpCircleIcon} strokeWidth={2} />,
  },
]

export const navLinks: SidebarNavItem[] = [
  ...navGroups.flatMap((group) =>
    group.items.flatMap((item) => (item.subItems?.length ? [item, ...item.subItems] : [item])),
  ),
  ...footerNavLinks,
]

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
        title: "Étude",
        path: "/admin/etude",
        icon: <HugeiconsIcon icon={Analytics02Icon} strokeWidth={2} />,
      },
      {
        title: "Publications",
        path: "/admin/publications",
        icon: <HugeiconsIcon icon={File02Icon} strokeWidth={2} />,
      },
    ],
  },
  {
    label: "Boutique",
    items: [
      {
        title: "Commandes",
        path: "/admin/commandes",
        icon: <HugeiconsIcon icon={ShoppingCart01Icon} strokeWidth={2} />,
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
        title: "Tâches",
        path: "/admin/taches",
        icon: <HugeiconsIcon icon={Analytics02Icon} strokeWidth={2} />,
      },
      {
        title: "E-mails",
        path: "/admin/emails",
        icon: <HugeiconsIcon icon={File02Icon} strokeWidth={2} />,
      },
      {
        title: "Paramètres",
        path: "/admin/parametres",
        icon: <HugeiconsIcon icon={Settings01Icon} strokeWidth={2} />,
      },
    ],
  },
]

export const footerNavLinks: SidebarNavItem[] = [
  {
    title: "Voir la boutique",
    path: "/fr",
    icon: <HugeiconsIcon icon={HelpCircleIcon} strokeWidth={2} />,
  },
]

export const navLinks: SidebarNavItem[] = [
  ...navGroups.flatMap((group) =>
    group.items.flatMap((item) => (item.subItems?.length ? [item, ...item.subItems] : [item])),
  ),
  ...footerNavLinks,
]

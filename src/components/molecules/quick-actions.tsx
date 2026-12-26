import {
  Add01Icon,
  ArrowRight01Icon,
  DeliveryTruck01Icon,
  Download01Icon,
  Settings02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/atoms/item"

const actions = [
  {
    title: "Ajouter un produit",
    description: "Créer un modèle.",
    href: "#",
    icon: <HugeiconsIcon icon={Add01Icon} strokeWidth={2} aria-hidden="true" />,
  },
  {
    title: "Traiter les commandes reçues",
    description: "À valider.",
    href: "#",
    icon: <HugeiconsIcon icon={DeliveryTruck01Icon} strokeWidth={2} aria-hidden="true" />,
  },
  {
    title: "Paramètres",
    description: "Délais et paiement.",
    href: "#",
    icon: <HugeiconsIcon icon={Settings02Icon} strokeWidth={2} aria-hidden="true" />,
  },
  {
    title: "Exporter les ventes",
    description: "Fichier CSV.",
    href: "#",
    icon: <HugeiconsIcon icon={Download01Icon} strokeWidth={2} aria-hidden="true" />,
  },
] as const

export function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Actions rapides</CardTitle>
        <CardDescription>Accès directs.</CardDescription>
      </CardHeader>
      <CardContent>
        <ItemGroup className="gap-0">
          {actions.map((a) => (
            <Item key={a.title} size="sm" render={<a href={a.href} />}>
              <ItemMedia variant="icon">{a.icon}</ItemMedia>
              <ItemContent>
                <ItemTitle>{a.title}</ItemTitle>
                <ItemDescription className="line-clamp-1">{a.description}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  strokeWidth={2}
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}

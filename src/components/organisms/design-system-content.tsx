"use client"

import { Avatar, AvatarFallback } from "@/components/atoms/avatar"
import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Checkbox } from "@/components/atoms/checkbox"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { Skeleton } from "@/components/atoms/skeleton"
import { Textarea } from "@/components/atoms/textarea"
import BlurText from "@/components/molecules/BlurText"
import { Showcase } from "@/components/molecules/showcase"
import { DesignSystemTemplate } from "@/components/templates/design-system-template"

const TOKENS = [
  { name: "background", swatch: "bg-background", note: "Fond de page, blanc" },
  { name: "foreground", swatch: "bg-foreground", note: "Texte courant, 19,91:1" },
  { name: "primary", swatch: "bg-primary", note: "Surfaces pleines seulement" },
  { name: "accent-ink", swatch: "bg-accent-ink", note: "Lien, bordure, sélection" },
  { name: "muted", swatch: "bg-muted", note: "Fond discret" },
  { name: "muted-foreground", swatch: "bg-muted-foreground", note: "Texte discret, 7:1" },
  { name: "border", swatch: "bg-border", note: "Séparateur décoratif" },
  { name: "input", swatch: "bg-input", note: "Bordure de champ, 5,33:1" },
  { name: "destructive", swatch: "bg-destructive", note: "Erreur" },
] as const

export function DesignSystemContent() {
  return (
    <DesignSystemTemplate>
      <Showcase name="Jetons">
        <Showcase.Title level="jeton" />
        <Showcase.Description>
          Le jaune-vert n&apos;est jamais utilisé en texte ou en bordure sur fond blanc (1,17:1).
        </Showcase.Description>
        <Showcase.Preview>
          <ul className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
            {TOKENS.map((token) => (
              <li key={token.name} className="flex items-center gap-3">
                <span aria-hidden="true" className={`${token.swatch} size-10 shrink-0 border`} />
                <span className="flex flex-col text-sm">
                  <code>{token.name}</code>
                  <span className="text-muted-foreground">{token.note}</span>
                </span>
              </li>
            ))}
          </ul>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Button">
        <Showcase.Title />
        <Showcase.Description>
          Action principale (jaune-vert plein), secondaire, avec états et tailles.
        </Showcase.Description>
        <Showcase.Preview>
          <Button>Ajouter au panier</Button>
          <Button variant="secondary">Secondaire</Button>
          <Button variant="outline">Contour</Button>
          <Button variant="ghost">Fantôme</Button>
          <Button variant="destructive">Annuler la commande</Button>
          <Button variant="link">Suivre ma commande</Button>
          <Button size="sm">Petit</Button>
          <Button size="lg">Grand</Button>
          <Button disabled>Désactivé</Button>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Badge">
        <Showcase.Title />
        <Showcase.Description>
          Étiquette courte pour un statut ou une catégorie.
        </Showcase.Description>
        <Showcase.Preview>
          <Badge>Par défaut</Badge>
          <Badge variant="secondary">Secondaire</Badge>
          <Badge variant="outline">Contour</Badge>
          <Badge variant="destructive">Erreur</Badge>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Champs">
        <Showcase.Title />
        <Showcase.Description>
          Label, Input, Textarea et Checkbox, en état normal et désactivé.
        </Showcase.Description>
        <Showcase.Preview>
          <div className="flex w-full max-w-sm flex-col gap-3">
            <Label htmlFor="ds-phone">Numéro Mobile Money</Label>
            <Input id="ds-phone" inputMode="tel" placeholder="07 00 00 00 00" />
            <Label htmlFor="ds-note">Message</Label>
            <Textarea id="ds-note" placeholder="Une précision sur votre commande" />
            <Input disabled placeholder="Désactivé" />
            <div className="flex items-center gap-2">
              <Checkbox id="ds-ok" />
              <Label htmlFor="ds-ok">J&apos;ai lu les conditions de paiement</Label>
            </div>
          </div>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Card">
        <Showcase.Title />
        <Showcase.Description>Conteneur de produit, de panier ou de commande.</Showcase.Description>
        <Showcase.Preview>
          <Card className="w-full max-w-xs">
            <CardHeader>
              <CardTitle>Tee-shirt personnalisable</CardTitle>
              <CardDescription>Couleur, taille, matière, style</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-bold tabular-nums">12 000 FCFA</p>
            </CardContent>
          </Card>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Avatar">
        <Showcase.Title />
        <Showcase.Description>Visage ou initiales, avec repli obligatoire.</Showcase.Description>
        <Showcase.Preview>
          <Avatar>
            <AvatarFallback>ZS</AvatarFallback>
          </Avatar>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Skeleton">
        <Showcase.Title />
        <Showcase.Description>Espace réservé pendant un chargement.</Showcase.Description>
        <Showcase.Preview>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="size-10" />
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>
      <Showcase name="BlurText">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          Texte qui se précise à l&apos;apparition (registre @react-bits, Motion).
        </Showcase.Description>
        <Showcase.Preview>
          <BlurText text="Votre maillot, votre style." className="text-xl font-semibold" />
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>
    </DesignSystemTemplate>
  )
}

"use client"

import { useState } from "react"

import { Avatar, AvatarFallback } from "@/components/atoms/avatar"
import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { Checkbox } from "@/components/atoms/checkbox"
import { Input } from "@/components/atoms/input"
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/atoms/item"
import { Label } from "@/components/atoms/label"
import { PriceFcfa } from "@/components/atoms/price-fcfa"
import { Skeleton } from "@/components/atoms/skeleton"
import { Textarea } from "@/components/atoms/textarea"
import { TransparencyBadge } from "@/components/atoms/transparency-badge"
import BlurText from "@/components/molecules/BlurText"
import { ColorPicker } from "@/components/molecules/color-picker"
import { FormField } from "@/components/molecules/form-field"
import { OrderTimeline } from "@/components/molecules/order-timeline"
import { ProductGallery2D } from "@/components/molecules/product-gallery-2d"
import { Showcase } from "@/components/molecules/showcase"
import { StudioLink } from "@/components/molecules/studio-link"
import { TeeSilhouetteSvg } from "@/components/molecules/tee-silhouette-svg"
import { ButtonShowcase } from "@/components/organisms/button-showcase"
import { ModalShowcase } from "@/components/organisms/modal-showcase"
import { SiteFooter } from "@/components/organisms/site-footer"
import { DesignSystemTemplate } from "@/components/templates/design-system-template"
import type { PublicColor } from "@/modules/colors/domain"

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

const DEMO_SWATCHES: readonly PublicColor[] = [
  { id: "noir", hex: "var(--foreground)", label: "Noir profond" },
  { id: "coton", hex: "var(--muted)", label: "Blanc coton" },
  { id: "rouge", hex: "var(--destructive)", label: "Rouge latérite" },
  { id: "citron", hex: "var(--primary)", label: "Accent studio" },
]

const CUTS = [
  { id: "classique", label: "Classique", materialId: "coton_180", weight: "180 g/m²" },
  { id: "col_v", label: "Col V", materialId: "coton_180", weight: "180 g/m²" },
  { id: "oversize", label: "Oversize", materialId: "coton_280", weight: "280 g/m²" },
  { id: "polo", label: "Polo", materialId: "pique_220", weight: "220 g/m²" },
] as const

const SIZES = ["S", "M", "L", "XL", "XXL"] as const

export function DesignSystemContent() {
  const [selectedColorId, setSelectedColorId] = useState<string>("noir")
  const [quantity, setQuantity] = useState<number>(1)
  const [matrix, setMatrix] = useState<Record<string, number>>({ M: 2, L: 3 })

  const activeColor = DEMO_SWATCHES.find((c) => c.id === selectedColorId) ?? DEMO_SWATCHES[0]
  const matrixTotal = Object.values(matrix).reduce((sum, q) => sum + q, 0)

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
          Action principale (éditoriale : coins carrés, bordure noire, ombre offset au survol),
          secondaire, succès, erreur, états désactivés et tailles.
        </Showcase.Description>
        <Showcase.Preview>
          <Button>Ajouter au panier</Button>
          <Button variant="secondary">Secondaire</Button>
          <Button variant="outline">Contour</Button>
          <Button variant="ghost">Fantôme</Button>
          <Button variant="success">Succès</Button>
          <Button variant="error">Erreur</Button>
          <Button variant="destructive">Annuler la commande</Button>
          <Button variant="link">Suivre ma commande</Button>
          <Button size="sm">Petit</Button>
          <Button size="lg">Grand</Button>
          <Button disabled>Désactivé</Button>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="ActionButton">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          Option B, Console compacte. La largeur ne bouge pas d&apos;un état à l&apos;autre. Tailles
          tactiles : <code>touch</code> (48 px) et <code>touch-sm</code> (44 px).
        </Showcase.Description>
        <Showcase.Preview>
          <ButtonShowcase />
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Modal">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          En-tête commun : logo, fermeture, puis titre (<code>title</code>). Le logo se remplace par
          la prop <code>logo</code>. Fenêtre centrée, ou tiroir à droite, à gauche ou en bas.
        </Showcase.Description>
        <Showcase.Preview>
          <ModalShowcase />
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="StudioLink">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          Lien vers le studio sur fond noir : vignette de motif, inversion au survol. Aucune ombre
          offset, réservée aux boutons.
        </Showcase.Description>
        <Showcase.Preview>
          <div className="w-full bg-foreground p-6">
            <StudioLink locale="fr" />
          </div>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="FormField">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          Libellé, champ de 48 px, aide et erreur reliées. Aucune ombre offset, réservée aux
          boutons.
        </Showcase.Description>
        <Showcase.Preview>
          <div className="grid w-full gap-6 sm:grid-cols-2">
            <FormField
              hint="Il figure sur votre reçu."
              id="ds-order"
              label="Numéro de commande"
              placeholder="ZB-2026-0001"
            />
            <FormField
              defaultValue="awa@"
              error="Vérifiez l'adresse e-mail."
              id="ds-email"
              label="E-mail (facultatif)"
            />
          </div>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="OrderTimeline">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          Chronologie du suivi : l&apos;étape en cours porte ses détails et son action.
        </Showcase.Description>
        <Showcase.Preview>
          <div className="grid w-full gap-10 md:grid-cols-3">
            <OrderTimeline status="recue" />
            <OrderTimeline status="en_suivi" />
            <OrderTimeline status="annulee">{{ recue: "Détail de la commande" }}</OrderTimeline>
          </div>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Pages Suivi, SAV, Studio et connexion">
        <Showcase.Title level="page" />
        <Showcase.Description>
          Suivi en chronologie, SAV message d&apos;abord, Studio établi, connexion en deux volets.
        </Showcase.Description>
        <Showcase.Preview>
          <Button
            nativeButton={false}
            render={<a href="/fr/suivi">Suivi</a>}
            variant="outline"
            size="touch-sm"
          />
          <Button
            nativeButton={false}
            render={<a href="/fr/sav">SAV</a>}
            variant="outline"
            size="touch-sm"
          />
          <Button
            nativeButton={false}
            render={<a href="/fr/studio">Studio</a>}
            variant="outline"
            size="touch-sm"
          />
          <Button
            nativeButton={false}
            render={<a href="/admin/login">Connexion</a>}
            variant="outline"
            size="touch-sm"
          />
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="HomeContent">
        <Showcase.Title level="organisme" />
        <Showcase.Description>
          Accueil, en français et en anglais : la « Cabine » pour essayer une coupe et une couleur,
          puis le « Rayon » avec toutes les coupes. La couleur choisie teinte les deux.
        </Showcase.Description>
        <Showcase.Preview>
          {[
            { href: "/fr", label: "Ouvrir l'accueil" },
            { href: "/en", label: "Ouvrir l'accueil en anglais" },
          ].map((link) => (
            <a
              className="inline-flex min-h-11 items-center px-2 text-sm font-semibold underline underline-offset-4"
              href={link.href}
              key={link.href}
            >
              {link.label}
            </a>
          ))}
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="SiteFooter">
        <Showcase.Title level="organisme" />
        <Showcase.Description>
          Pied de page public « Suivi d&apos;abord », en français et en anglais. Le champ ouvre la
          page de suivi avec le numéro prérempli ; ce bloc est absent de la page de suivi.
        </Showcase.Description>
        <Showcase.Preview>
          <div className="w-full min-w-0">
            <SiteFooter locale="fr" />
          </div>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Badge & TransparencyBadge">
        <Showcase.Title />
        <Showcase.Description>
          Étiquettes courtes, variante lien corrigée sur <code>text-accent-ink</code> (jamais{" "}
          <code>text-primary</code> sur blanc) et badges de transparence DÉMO / SIMULÉ.
        </Showcase.Description>
        <Showcase.Preview>
          <Badge>Par défaut</Badge>
          <Badge variant="secondary">Secondaire</Badge>
          <Badge variant="outline">Contour</Badge>
          <Badge variant="destructive">Erreur</Badge>
          <Badge variant="link">Lien contrasté</Badge>
          <TransparencyBadge />
          <TransparencyBadge mode="simulated" />
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Item">
        <Showcase.Title />
        <Showcase.Description>
          Ligne de liste réutilisable avec survol de lien sur <code>accent-ink</code> (aucun{" "}
          <code>text-primary</code> sur fond clair).
        </Showcase.Description>
        <Showcase.Preview>
          <Item className="w-full max-w-md" variant="outline">
            <ItemContent>
              <ItemTitle>Tee-shirt Uni Classique</ItemTitle>
              <ItemDescription>
                Coton 180 g/m² · <a href="#preview">Voir la coupe et les teintes validées</a>
              </ItemDescription>
            </ItemContent>
          </Item>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="PriceFcfa">
        <Showcase.Title />
        <Showcase.Description>
          Formatage monétaire homogène en FCFA avec chiffres tabulaires (<code>tabular-nums</code>).
        </Showcase.Description>
        <Showcase.Preview>
          <span className="text-base font-medium">
            <PriceFcfa amount={8500} />
          </span>
          <span className="text-xl font-bold">
            <PriceFcfa amount={12000} />
          </span>
          <span className="text-2xl font-bold">
            <PriceFcfa amount={45000} />
          </span>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="ColorPicker">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          Sélecteur de teintes validées avec pastille <code>ColorSwatch</code>, bordure active{" "}
          <code>border-2 border-accent-ink</code> et cible tactile 44 px.
        </Showcase.Description>
        <Showcase.Preview>
          <ColorPicker
            colors={DEMO_SWATCHES}
            locale="fr"
            onChange={setSelectedColorId}
            value={selectedColorId}
          />
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="TeeSilhouetteSvg">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          Silhouettes vectorielles paramétriques par coupe (Classique, Col V, Oversize, Polo) et
          grammage (trame et coutures), teintées dynamiquement par la couleur sélectionnée.
        </Showcase.Description>
        <Showcase.Preview>
          <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4">
            {CUTS.map((cut) => (
              <div
                className="flex flex-col items-center gap-2 rounded-sm border border-border bg-muted/40 p-3"
                key={cut.id}
              >
                <div className="h-28 w-28">
                  <TeeSilhouetteSvg
                    hex={activeColor?.hex ?? "var(--foreground)"}
                    materialId={cut.materialId}
                    styleId={cut.id}
                  />
                </div>
                <p className="text-xs font-semibold">{cut.label}</p>
                <p className="text-xs text-muted-foreground">{cut.weight}</p>
              </div>
            ))}
          </div>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="ProductGallery2D">
        <Showcase.Title level="molécule" />
        <Showcase.Description>
          Galerie 2D multi-angles (Face, Dos, Détail textile) chargée sans Three.js.
        </Showcase.Description>
        <Showcase.Preview>
          <div className="w-full max-w-sm">
            <ProductGallery2D
              hex={activeColor?.hex ?? "var(--foreground)"}
              label={activeColor?.label ?? "Noir profond"}
              locale="fr"
              materialId="coton_240"
              styleId="oversize"
            />
          </div>
        </Showcase.Preview>
        <Showcase.End />
      </Showcase>

      <Showcase name="Steppers & Matrice commande groupée">
        <Showcase.Title level="organisme" />
        <Showcase.Description>
          Contrôle de quantité standard (− / + et saisie directe, 44 px min.) et matrice tailles ×
          quantités de l&apos;onglet « Commande groupée ».
        </Showcase.Description>
        <Showcase.Preview>
          <div className="flex w-full flex-col gap-5">
            <div className="flex items-center gap-1">
              <Button
                aria-label="Diminuer la quantité"
                className="min-h-11 min-w-11 text-lg font-bold"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                type="button"
                variant="outline"
              >
                −
              </Button>
              <Input
                aria-label="Quantité"
                className="min-h-11 w-20 text-center text-base tabular-nums"
                min={1}
                onChange={(e) => setQuantity(Math.max(1, Number.parseInt(e.target.value, 10) || 1))}
                type="number"
                value={quantity}
              />
              <Button
                aria-label="Augmenter la quantité"
                className="min-h-11 min-w-11 text-lg font-bold"
                onClick={() => setQuantity((q) => q + 1)}
                type="button"
                variant="outline"
              >
                +
              </Button>
            </div>

            <div className="max-w-lg space-y-2">
              <div className="grid grid-cols-5 gap-2">
                {SIZES.map((s) => (
                  <label
                    className="flex flex-col items-center gap-1 rounded-sm border border-border p-2 text-xs font-bold"
                    htmlFor={`ds-matrix-${s}`}
                    key={s}
                  >
                    <span>{s}</span>
                    <Input
                      className="min-h-10 w-full text-center text-base tabular-nums"
                      id={`ds-matrix-${s}`}
                      min={0}
                      onChange={(e) =>
                        setMatrix((prev) => ({
                          ...prev,
                          [s]: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                        }))
                      }
                      type="number"
                      value={matrix[s] ?? 0}
                    />
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">
                Total : {matrixTotal} pièce(s)
              </p>
            </div>
          </div>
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
              <CardDescription>Couleur, taille, matière, coupe</CardDescription>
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

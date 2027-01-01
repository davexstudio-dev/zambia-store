"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import { useState } from "react"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { orpc } from "@/lib/query/orpc"
import {
  type AdminProduct,
  type CatalogOption,
  PRODUCT_CATEGORIES,
  PRODUCT_SIZES,
  PRODUCT_VIEWS,
  type ProductCategory,
} from "@/modules/catalog/domain"

const VIEW_LABELS = { front: "Face", back: "Dos", side: "Côté", detail: "Détail" }

/** One option per line: id ; French label ; English label ; extra price in FCFA ; g/m² (fabrics). */
function parseOptions(text: string): CatalogOption[] {
  return text
    .split("\n")
    .map((line) => line.split(";").map((part) => part.trim()))
    .filter(([id]) => id)
    .map(([id = "", labelFr = "", labelEn = "", price = "0", gsm = ""]) => ({
      id,
      labelFr,
      labelEn,
      supplementFcfa: Number.parseInt(price, 10) || 0,
      ...(Number.parseInt(gsm, 10) ? { gsm: Number.parseInt(gsm, 10) } : {}),
    }))
}

function printOptions(options: readonly CatalogOption[]): string {
  return options
    .map((o) =>
      [o.id, o.labelFr, o.labelEn, o.supplementFcfa, o.gsm]
        .filter((v) => v !== undefined)
        .join(" ; "),
    )
    .join("\n")
}

export function AdminProductForm({
  product,
  onSaved,
}: {
  product?: AdminProduct
  onSaved: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const prefix = product?.id ?? "new"
  const create = useMutation(orpc.catalog.adminCreate.mutationOptions())
  const update = useMutation(orpc.catalog.adminUpdate.mutationOptions())
  const palette = useQuery(orpc.colors.adminList.queryOptions())

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const form = event.currentTarget
    const data = new FormData(form)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    const materials = parseOptions(text("materials"))
    // Le grammage ne décrit qu'une matière.
    const styles = parseOptions(text("styles")).map(({ gsm: _, ...style }) => style)
    const sizes = data.getAll("sizes").map(String)
    const input = {
      slug: product?.slug ?? text("slug"),
      nameFr: text("nameFr"),
      nameEn: text("nameEn"),
      descriptionFr: text("descriptionFr"),
      descriptionEn: text("descriptionEn"),
      category: text("category") as ProductCategory,
      basePriceFcfa: Number.parseInt(text("price"), 10),
      isDemo: data.get("isDemo") === "on",
      materials,
      styles,
      sizes,
      photos: Object.fromEntries(
        PRODUCT_VIEWS.map((view) => [view, text(`photo-${view}`)]).filter(([, path]) => path),
      ),
      // Liste pas encore chargée : les teintes enregistrées ne bougent pas.
      ...(palette.data ? { colorIds: data.getAll("colors").map(String) } : {}),
      // Every combination of the listed fabrics, cuts and sizes is offered.
      allowedCombinations: materials.flatMap((material) =>
        styles.flatMap((style) =>
          sizes.map((size) => ({ materialId: material.id, styleId: style.id, size })),
        ),
      ),
    }
    try {
      if (product) await update.mutateAsync({ ...input, id: product.id })
      else await create.mutateAsync(input)
      if (!product) form.reset()
      onSaved()
    } catch {
      setError(
        "Enregistrement refusé. Vérifiez chaque champ (adresse unique, au moins une option).",
      )
    }
  }

  const field = (name: string, label: string, value: string, type = "text") => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`${prefix}-${name}`}>{label}</Label>
      <Input
        className="min-h-11 text-base"
        defaultValue={value}
        id={`${prefix}-${name}`}
        name={name}
        required
        type={type}
      />
    </div>
  )

  const area = (name: string, label: string, value: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`${prefix}-${name}`}>{label}</Label>
      <Textarea
        className="text-base"
        defaultValue={value}
        id={`${prefix}-${name}`}
        name={name}
        required
      />
    </div>
  )

  return (
    <form className="grid gap-3" onSubmit={submit}>
      {!product && field("slug", "Adresse (lettres, chiffres, tirets)", "")}
      {field("nameFr", "Nom (FR)", product?.nameFr ?? "")}
      {field("nameEn", "Nom (EN)", product?.nameEn ?? "")}
      {area("descriptionFr", "Description (FR)", product?.descriptionFr ?? "")}
      {area("descriptionEn", "Description (EN)", product?.descriptionEn ?? "")}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${prefix}-category`}>Catégorie</Label>
        <select
          className="min-h-11 rounded-sm border border-input bg-background px-2 text-base"
          defaultValue={product?.category ?? "classique"}
          id={`${prefix}-category`}
          name="category"
        >
          {PRODUCT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>
      {field("price", "Prix de base (FCFA)", String(product?.basePriceFcfa ?? ""), "number")}
      {area(
        "materials",
        "Matières (une par ligne : id ; nom FR ; nom EN ; supplément ; grammage g/m²)",
        printOptions(product?.materials ?? []),
      )}
      {area(
        "styles",
        "Coupes (une par ligne : id ; nom FR ; nom EN ; supplément)",
        printOptions(product?.styles ?? []),
      )}
      <fieldset className="grid gap-3">
        <legend className="text-sm font-medium">
          Photos (facultatif, fichiers du dossier public, ex. /produits/tee-face.webp)
        </legend>
        {PRODUCT_VIEWS.map((view) => (
          <div className="flex flex-col gap-1.5" key={view}>
            <Label htmlFor={`${prefix}-photo-${view}`}>{VIEW_LABELS[view]}</Label>
            <Input
              className="min-h-11 text-base"
              defaultValue={product?.photos?.[view] ?? ""}
              id={`${prefix}-photo-${view}`}
              name={`photo-${view}`}
            />
          </div>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap gap-3">
        <legend className="text-sm font-medium">Tailles</legend>
        {PRODUCT_SIZES.map((size) => (
          <label className="flex min-h-11 items-center gap-1 text-sm" key={size}>
            <input
              defaultChecked={product ? product.sizes.includes(size) : true}
              name="sizes"
              type="checkbox"
              value={size}
            />
            {size}
          </label>
        ))}
      </fieldset>
      {palette.data && (
        <fieldset className="flex flex-wrap gap-3">
          <legend className="text-sm font-medium">
            Teintes proposées (aucune cochée : toutes les teintes validées)
          </legend>
          {palette.data
            .filter(
              (color) =>
                product?.colorIds?.includes(color.id) ||
                color.labels.some((l) => l.locale === "fr" && l.status === "validee"),
            )
            .map((color) => (
              <label className="flex min-h-11 items-center gap-1 text-sm" key={color.id}>
                <input
                  defaultChecked={product?.colorIds?.includes(color.id) ?? false}
                  name="colors"
                  type="checkbox"
                  value={color.id}
                />
                {color.labels.find((label) => label.locale === "fr")?.label ?? color.hex}
              </label>
            ))}
        </fieldset>
      )}
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input defaultChecked={product?.isDemo ?? true} name="isDemo" type="checkbox" />
        Données de démonstration (badge DÉMO)
      </label>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button className="min-h-11 w-fit" type="submit">
        {product ? "Enregistrer les modifications" : "Créer le produit (brouillon)"}
      </Button>
    </form>
  )
}

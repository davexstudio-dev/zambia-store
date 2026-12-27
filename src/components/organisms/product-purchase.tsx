"use client"

import Link from "next/link"
import { useState } from "react"

import {
  type ConfiguredCartLine,
  ProductConfigurator,
  type ProductConfiguratorProps,
} from "@/components/organisms/product-configurator"
import { useCartStore } from "@/stores/cart-store"

/** Connects the product configurator to the cart kept on the device. */
export function ProductPurchase({
  product,
  colors,
  locale,
}: Omit<ProductConfiguratorProps, "onAddLines">) {
  const addItems = useCartStore((state) => state.addItems)
  const [added, setAdded] = useState(false)

  function handleAdd(lines: ConfiguredCartLine[]) {
    addItems(
      lines.map((line) => {
        const material = product.materials.find((m) => m.id === line.materialId)
        const style = product.styles.find((s) => s.id === line.styleId)
        return {
          ...line,
          productName: product.name,
          materialLabel: (locale === "en" ? material?.labelEn : material?.labelFr) ?? "",
          styleLabel: (locale === "en" ? style?.labelEn : style?.labelFr) ?? "",
        }
      }),
    )
    setAdded(true)
  }

  return (
    <>
      {added && (
        <p className="mb-4 text-sm font-medium">
          <Link
            className="inline-flex min-h-11 items-center text-accent-ink underline underline-offset-4"
            href={`/${locale}/panier`}
          >
            {locale === "en" ? "View my cart" : "Voir mon panier"}
          </Link>
        </p>
      )}
      <ProductConfigurator
        colors={colors}
        locale={locale}
        onAddLines={handleAdd}
        product={product}
      />
    </>
  )
}

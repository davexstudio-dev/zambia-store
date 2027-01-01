"use client"

import {
  type ConfiguredCartLine,
  ProductConfigurator,
  type ProductConfiguratorProps,
} from "@/components/organisms/product-configurator"
import { readConsent } from "@/lib/consent"
import { useCartStore } from "@/stores/cart-store"

/** Fiche produit : le configurateur, dont le tiroir porte la seule commande groupée. */
export function ProductPurchase({
  product,
  colors,
  initialColorId,
  locale,
}: Omit<ProductConfiguratorProps, "onAddLines">) {
  const addItems = useCartStore((state) => state.addItems)
  const openCart = useCartStore((state) => state.setDrawerOpen)

  function handleAdd(lines: ConfiguredCartLine[]) {
    // Without consent nothing is added: the drawer explains why and offers to accept.
    if (readConsent() !== "granted") return openCart(true)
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
    openCart(true)
  }

  return (
    <ProductConfigurator
      colors={colors}
      initialColorId={initialColorId}
      locale={locale}
      onAddLines={handleAdd}
      product={product}
    />
  )
}

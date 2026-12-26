import { getDb } from "@/db"
import { seedDemoCatalog } from "@/modules/catalog/server"

/**
 * Script de graines explicite et idempotent (pnpm db:seed).
 */
async function main() {
  const db = getDb()
  if (!db) {
    console.log("DATABASE_URL absent : seed ignoré.")
    return
  }
  const inserted = await seedDemoCatalog(db)
  console.log(`Seed catalogue terminé (${inserted} produit(s) de démo ajouté(s)).`)
}

main().catch((error) => {
  console.error("Échec du seed :", error)
  process.exit(1)
})

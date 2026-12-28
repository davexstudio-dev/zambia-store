import { getDb } from "@/db"
import { seedDemoCatalog } from "@/modules/catalog/server"
import { seedDemoColors } from "@/modules/colors/seed"
import { seedBlog } from "@/modules/content/server"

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
  const palette = await seedDemoColors(db)
  await seedBlog(db)
  console.log(`Seed terminé : ${inserted} produit(s), ${palette} couleur(s) de démo, blog à jour.`)
}

// The connection pool would keep the script alive once the work is done.
main().then(
  () => process.exit(0),
  (error) => {
    console.error("Échec du seed :", error)
    process.exit(1)
  },
)

import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error("DATABASE_URL est requis pour exécuter les migrations Drizzle.")
  }
  const client = postgres(url, { max: 1 })
  try {
    const db = drizzle(client)
    await migrate(db, { migrationsFolder: "drizzle" })
    console.log("Migrations Drizzle appliquées avec succès.")
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error("Échec des migrations Drizzle :", error)
  process.exit(1)
})

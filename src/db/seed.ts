/**
 * Script de graines explicite et idempotent (pnpm db:seed).
 * Les données métier de catalogue et d'appellations seront ajoutées par les tickets #5 et #6.
 */
async function main() {
  console.log("Aucune graine métier configurée pour le socle du ticket #3 (idempotent).")
}

main().catch((error) => {
  console.error("Échec du seed :", error)
  process.exit(1)
})

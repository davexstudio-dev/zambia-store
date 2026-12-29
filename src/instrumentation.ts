/** Au démarrage du serveur : mieux vaut s'arrêter que servir sans pouvoir lire les réglages. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return
  const { requireSettingsKey } = await import("@/server/settings-key")
  requireSettingsKey(process.env)
}

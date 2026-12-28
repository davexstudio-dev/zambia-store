export type ThreeDFallbackReason = "no_webgl" | "save_data"

export type ThreeDCapability = {
  supported: boolean
  reason: ThreeDFallbackReason | null
  reducedMotion: boolean
}

export type ThreeDCapabilityProbe = {
  hasWebGL: boolean
  saveData: boolean
  reducedMotion: boolean
}

export function detectThreeDCapability(probe: ThreeDCapabilityProbe): ThreeDCapability {
  if (probe.saveData) {
    return { supported: false, reason: "save_data", reducedMotion: probe.reducedMotion }
  }
  if (!probe.hasWebGL) {
    return { supported: false, reason: "no_webgl", reducedMotion: probe.reducedMotion }
  }
  return { supported: true, reason: null, reducedMotion: probe.reducedMotion }
}

export function probeBrowserThreeDCapability(): ThreeDCapability {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { supported: false, reason: "no_webgl", reducedMotion: false }
  }

  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  const saveData = Boolean(connection?.saveData)

  const reducedMotion =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false

  let hasWebGL = false
  try {
    const canvas = document.createElement("canvas")
    hasWebGL = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"))
  } catch {
    hasWebGL = false
  }

  return detectThreeDCapability({ hasWebGL, saveData, reducedMotion })
}

export function fallbackMessageForReason(
  reason: ThreeDFallbackReason,
  locale: "fr" | "en" = "fr",
): string {
  if (reason === "save_data") {
    return locale === "en"
      ? "The 3D view is off because data saver is on. The 2D view stays."
      : "La vue 3D est désactivée car le mode économie de données est actif. Affichage 2D conservé."
  }
  return locale === "en"
    ? "The 3D view is not available on this device (no WebGL). The 2D view stays."
    : "La vue 3D n'est pas disponible sur cet appareil (WebGL absent). Affichage 2D conservé."
}

export function fabricWeightForMaterial(materialId: string): string {
  if (materialId.includes("280")) return "280 g/m²"
  if (materialId.includes("240")) return "240 g/m²"
  return "180 g/m²"
}

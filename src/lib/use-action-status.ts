import { useCallback, useEffect, useRef, useState } from "react"

import type { ActionButtonStatus } from "@/components/molecules/action-button"

/** Temps laissé à la coche de succès avant de remplacer l'écran qui porte le bouton. */
const SUCCESS_PAUSE_MS = 450
const REVERT_MS = 1800

/** États d'un `ActionButton` : revient seul au repos après un succès ou une erreur. */
export function useActionStatus() {
  const [status, setStatus] = useState<ActionButtonStatus>("idle")
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const set = useCallback((next: ActionButtonStatus) => {
    window.clearTimeout(timer.current)
    setStatus(next)
    if (next === "success" || next === "error") {
      timer.current = window.setTimeout(() => setStatus("idle"), REVERT_MS)
    }
  }, [])

  /** Affiche le succès, puis rend la main une fois la coche tracée. */
  const succeed = useCallback(() => {
    set("success")
    return new Promise<void>((resolve) => window.setTimeout(resolve, SUCCESS_PAUSE_MS))
  }, [set])

  return { status, set, succeed, locked: status === "loading" || status === "success" }
}

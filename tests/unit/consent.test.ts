// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"

import { CONSENT_KEY, consentStorage, readConsent, setConsent } from "@/lib/consent"
import { useOrderVaultStore } from "@/stores/order-vault-store"

beforeEach(() => {
  window.localStorage.clear()
  // biome-ignore lint/suspicious/noDocumentCookie: resetting the test cookie jar
  document.cookie = `${CONSENT_KEY}=; path=/; max-age=0`
  useOrderVaultStore.setState({ entries: [] })
})

describe("consentement visiteur", () => {
  it("n'écrit rien tant que le consentement n'est pas donné", () => {
    useOrderVaultStore.getState().saveOrder({ orderNumber: "ZB-1", trackingCode: "SECRET" })
    consentStorage.setItem("zambia-cart", "{}")
    expect(window.localStorage.length).toBe(0)

    setConsent("refused")
    useOrderVaultStore.getState().saveOrder({ orderNumber: "ZB-2", trackingCode: "SECRET" })
    expect(window.localStorage.getItem("zambia-order-vault")).toBeNull()
  })

  it("enregistre la réponse dans localStorage et un cookie, puis autorise l'écriture", () => {
    expect(readConsent()).toBeNull()
    setConsent("granted")
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe("granted")
    expect(document.cookie).toContain(`${CONSENT_KEY}=granted`)
    useOrderVaultStore.getState().saveOrder({ orderNumber: "ZB-3", trackingCode: "SECRET" })
    expect(window.localStorage.getItem("zambia-order-vault")).toContain("ZB-3")
  })

  it("retrouve la réponse par le cookie quand localStorage a été vidé", () => {
    setConsent("granted")
    window.localStorage.clear()
    expect(readConsent()).toBe("granted")
  })

  it("ne garde de l'état d'une commande que statut, total et date", () => {
    setConsent("granted")
    const vault = useOrderVaultStore.getState()
    vault.saveOrder({ orderNumber: "ZB-4", trackingCode: "SECRET" })
    useOrderVaultStore.getState().rememberState({
      orderNumber: "ZB-4",
      status: "validee",
      totalFcfa: 9000,
    })
    expect(Object.keys(useOrderVaultStore.getState().entries[0]?.snapshot ?? {})).toEqual([
      "status",
      "totalFcfa",
      "seenAt",
    ])
  })
})

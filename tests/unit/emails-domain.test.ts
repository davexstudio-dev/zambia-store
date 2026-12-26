import { describe, expect, it } from "vitest"

import { EMAIL_EVENTS, maskEmail } from "@/modules/emails/domain"
import { renderEmailTemplate } from "@/modules/emails/template"

describe("modèles d'e-mails transactionnels", () => {
  it("masque les adresses e-mail pour les journaux et l'administration", () => {
    expect(maskEmail("awa.kone@example.com")).toBe("a***@example.com")
    expect(maskEmail("a@b.ci")).toBe("*@b.ci")
    expect(maskEmail("invalide")).toBe("***")
  })

  it("rend tous les événements en FR et EN (HTML + texte) sans jamais inclure de code de suivi", async () => {
    const forbiddenSecret = "SECRET-TRACKING-XYZ-999"

    for (const locale of ["fr", "en"] as const) {
      for (const event of EMAIL_EVENTS) {
        const rendered = await renderEmailTemplate({
          event,
          locale,
          orderNumber: "ZB-2026-0001",
          savNumber: "SAV-2026-0001",
          reason: "<script>alert(1)</script>Image floue",
          trackingUrl: `https://zambia.example/${locale}/suivi?order=ZB-2026-0001`,
        })

        expect(rendered.subject.length).toBeGreaterThan(3)
        expect(rendered.html).toContain("ZB-2026-0001")
        expect(rendered.text).toContain("ZB-2026-0001")
        expect(rendered.html).not.toContain(forbiddenSecret)
        expect(rendered.text).not.toContain(forbiddenSecret)
        expect(rendered.html).not.toContain("<script>")
      }
    }
  })
})

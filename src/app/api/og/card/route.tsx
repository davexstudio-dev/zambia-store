import { ImageResponse } from "next/og"
import { z } from "zod"

import { SURVEY_OCCASIONS, type SurveyOccasion } from "@/modules/survey/domain"
import { withApiErrors } from "@/server/http"

const MESSAGES: Record<SurveyOccasion, { fr: string; en: string }> = {
  cadeau: {
    fr: "Un cadeau pensé pour durer.",
    en: "A gift crafted to last.",
  },
  evenement: {
    fr: "Prêt à marquer votre événement.",
    en: "Ready to mark your event.",
  },
  equipe: {
    fr: "L'allure d'une équipe unie.",
    en: "The look of a united team.",
  },
  quotidien: {
    fr: "Simplicité, confort et allure au quotidien.",
    en: "Simplicity, comfort and style every day.",
  },
  autre: {
    fr: "Merci de porter nos couleurs.",
    en: "Thank you for wearing our colours.",
  },
}

/** Carte sans occasion : la félicitation seule. */
const GENERIC = { fr: "Félicitations pour votre commande.", en: "Congratulations on your order." }

// Only listed occasions are printed: the address must not let anyone write on the card.
const querySchema = z.object({
  occasion: z.enum(SURVEY_OCCASIONS).optional().catch(undefined),
  locale: z.enum(["fr", "en"]).catch("fr"),
})

export const GET = withApiErrors("og-card", async (request) => {
  const { occasion, locale } = querySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  const line = (occasion ? MESSAGES[occasion] : GENERIC)[locale]

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: "56px",
        backgroundColor: "#090909",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 28,
          fontWeight: 700,
          color: "#dafb56",
          letterSpacing: "0.08em",
        }}
      >
        ZAMBIA STORE
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.15 }}>{line}</div>
        <div style={{ fontSize: 24, color: "#e4e4e0" }}>
          {locale === "en" ? "Thank you for your trust." : "Merci pour votre confiance."}
        </div>
      </div>
      <div style={{ fontSize: 18, color: "#b3b3ad" }}>{occasion?.toUpperCase() ?? ""}</div>
    </div>,
    {
      width: 1200,
      height: 630,
    },
  )
})

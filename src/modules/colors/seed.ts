import "server-only"

import { colors } from "@/db/schema"

import { type ColorsDatabase, createColor, setColorLabelStatus } from "./server"

const DEMO_ACTOR = "seed@zambia.local"

const DEMO_COLORS = [
  { hex: "#090909", fr: "Noir profond", en: "Deep black" },
  { hex: "#F4F1E8", fr: "Blanc coton", en: "Cotton white" },
  { hex: "#B3261E", fr: "Rouge latérite", en: "Laterite red" },
  { hex: "#1F4E79", fr: "Bleu lagune", en: "Lagoon blue" },
]

/** Demo palette, validated so the demonstration shop is usable. Skipped once colours exist. */
export async function seedDemoColors(db: ColorsDatabase, nowMs = Date.now()): Promise<number> {
  const [existing] = await db.select().from(colors).limit(1)
  if (existing) return 0
  for (const [index, color] of DEMO_COLORS.entries()) {
    const labels = { fr: color.fr, en: color.en }
    const created = await createColor(db, { hex: color.hex, labels }, DEMO_ACTOR, nowMs + index)
    for (const locale of ["fr", "en"] as const) {
      await setColorLabelStatus(
        db,
        { colorId: created.id, locale, status: "validee" },
        DEMO_ACTOR,
        nowMs + index,
      )
    }
  }
  return DEMO_COLORS.length
}

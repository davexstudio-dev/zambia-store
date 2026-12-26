import "server-only"

import { randomUUID } from "node:crypto"
import { and, desc, eq } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "@/db/schema"
import { colorLabelHistory, colorLabels, colors } from "@/db/schema"
import type { Locale } from "@/lib/i18n/config"
import { recordAuditLog } from "@/modules/audit/server"
import {
  type AdminColor,
  type ColorLabelStatus,
  nextLabelStatusOnEdit,
  normalizeHexColor,
  type PublicColor,
} from "./domain"

export type ColorsDatabase = Pick<
  PgDatabase<PgQueryResultHKT, typeof schema>,
  "insert" | "select" | "update"
>

export async function listPublicColors(db: ColorsDatabase, locale: Locale): Promise<PublicColor[]> {
  const rows = await db
    .select({
      id: colors.id,
      hex: colors.hex,
      label: colorLabels.label,
    })
    .from(colors)
    .innerJoin(
      colorLabels,
      and(
        eq(colorLabels.colorId, colors.id),
        eq(colorLabels.locale, locale),
        eq(colorLabels.status, "validee"),
      ),
    )
    .orderBy(desc(colors.createdAtMs))

  return rows
}

export async function listAdminColors(db: ColorsDatabase): Promise<AdminColor[]> {
  const colorRows = await db.select().from(colors).orderBy(desc(colors.createdAtMs))
  const labelRows = await db.select().from(colorLabels)
  const historyRows = await db
    .select()
    .from(colorLabelHistory)
    .orderBy(desc(colorLabelHistory.createdAtMs))

  return colorRows.map((color) => ({
    id: color.id,
    hex: color.hex,
    createdAt: new Date(color.createdAtMs).toISOString(),
    labels: labelRows
      .filter((row) => row.colorId === color.id)
      .map((row) => ({
        locale: row.locale as Locale,
        label: row.label,
        status: row.status as ColorLabelStatus,
        updatedBy: row.updatedBy,
        updatedAt: new Date(row.updatedAtMs).toISOString(),
      })),
    history: historyRows
      .filter((row) => row.colorId === color.id)
      .map((row) => ({
        id: row.id,
        locale: row.locale as Locale,
        label: row.label,
        status: row.status as ColorLabelStatus,
        actorEmail: row.actorEmail,
        createdAt: new Date(row.createdAtMs).toISOString(),
      })),
  }))
}

export async function createColor(
  db: ColorsDatabase,
  input: { hex: string; labels: Partial<Record<Locale, string>> },
  actorEmail: string,
  nowMs: number,
): Promise<AdminColor> {
  const id = randomUUID()
  const hex = normalizeHexColor(input.hex)

  await db.insert(colors).values({ id, hex, createdAtMs: nowMs })

  for (const locale of ["fr", "en"] as const) {
    const label = input.labels[locale]?.trim()
    if (!label) continue
    await db.insert(colorLabels).values({
      colorId: id,
      locale,
      label,
      status: "proposee",
      updatedBy: actorEmail,
      updatedAtMs: nowMs,
    })
    await db.insert(colorLabelHistory).values({
      id: randomUUID(),
      colorId: id,
      locale,
      label,
      status: "proposee",
      actorEmail,
      createdAtMs: nowMs,
    })
  }

  await recordAuditLog(db, {
    action: "color.created",
    entityType: "color",
    entityId: id,
    actorEmail,
    details: { hex },
    nowMs,
  })

  const list = await listAdminColors(db)
  const created = list.find((c) => c.id === id)
  if (!created) {
    throw new Error("Couleur créée introuvable.")
  }
  return created
}

export async function updateColorLabel(
  db: ColorsDatabase,
  input: { colorId: string; locale: Locale; label: string },
  actorEmail: string,
  nowMs: number,
): Promise<AdminColor | null> {
  const [existingColor] = await db.select().from(colors).where(eq(colors.id, input.colorId))
  if (!existingColor) return null

  const [existingLabel] = await db
    .select()
    .from(colorLabels)
    .where(and(eq(colorLabels.colorId, input.colorId), eq(colorLabels.locale, input.locale)))

  const status = nextLabelStatusOnEdit((existingLabel?.status as ColorLabelStatus) ?? "proposee")
  const label = input.label.trim()

  if (existingLabel) {
    await db
      .update(colorLabels)
      .set({ label, status, updatedBy: actorEmail, updatedAtMs: nowMs })
      .where(and(eq(colorLabels.colorId, input.colorId), eq(colorLabels.locale, input.locale)))
  } else {
    await db.insert(colorLabels).values({
      colorId: input.colorId,
      locale: input.locale,
      label,
      status,
      updatedBy: actorEmail,
      updatedAtMs: nowMs,
    })
  }

  await db.insert(colorLabelHistory).values({
    id: randomUUID(),
    colorId: input.colorId,
    locale: input.locale,
    label,
    status,
    actorEmail,
    createdAtMs: nowMs,
  })

  await recordAuditLog(db, {
    action: "color_label.updated",
    entityType: "color",
    entityId: input.colorId,
    actorEmail,
    details: { locale: input.locale, status },
    nowMs,
  })

  const list = await listAdminColors(db)
  return list.find((c) => c.id === input.colorId) ?? null
}

export async function setColorLabelStatus(
  db: ColorsDatabase,
  input: { colorId: string; locale: Locale; status: ColorLabelStatus },
  actorEmail: string,
  nowMs: number,
): Promise<AdminColor | null> {
  const [existingLabel] = await db
    .select()
    .from(colorLabels)
    .where(and(eq(colorLabels.colorId, input.colorId), eq(colorLabels.locale, input.locale)))

  if (!existingLabel) return null

  await db
    .update(colorLabels)
    .set({ status: input.status, updatedBy: actorEmail, updatedAtMs: nowMs })
    .where(and(eq(colorLabels.colorId, input.colorId), eq(colorLabels.locale, input.locale)))

  await db.insert(colorLabelHistory).values({
    id: randomUUID(),
    colorId: input.colorId,
    locale: input.locale,
    label: existingLabel.label,
    status: input.status,
    actorEmail,
    createdAtMs: nowMs,
  })

  await recordAuditLog(db, {
    action: `color_label.${input.status}`,
    entityType: "color",
    entityId: input.colorId,
    actorEmail,
    details: { locale: input.locale, status: input.status },
    nowMs,
  })

  const list = await listAdminColors(db)
  return list.find((c) => c.id === input.colorId) ?? null
}

import type { Locale } from "@/lib/i18n/config"

export const COLOR_LABEL_STATUSES = ["proposee", "validee", "retiree"] as const
export type ColorLabelStatus = (typeof COLOR_LABEL_STATUSES)[number]

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_RE.test(value.trim())
}

export function normalizeHexColor(value: string): string {
  return value.trim().toUpperCase()
}

/** Toute modification d'une appellation commerciale la renvoie systématiquement en validation. */
export function nextLabelStatusOnEdit(_currentStatus: ColorLabelStatus): ColorLabelStatus {
  return "proposee"
}

export type PublicColor = {
  id: string
  hex: string
  label: string
}

export type ColorLabelItem = {
  locale: Locale
  label: string
  status: ColorLabelStatus
  updatedBy: string
  updatedAt: string
}

export type ColorHistoryItem = {
  id: string
  locale: Locale
  label: string
  status: ColorLabelStatus
  actorEmail: string
  createdAt: string
}

export type AdminColor = {
  id: string
  hex: string
  labels: ColorLabelItem[]
  history: ColorHistoryItem[]
  createdAt: string
}

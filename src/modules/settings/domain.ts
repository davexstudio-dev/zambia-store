import { z } from "zod"

export const SETTING_KEYS = ["order_cancel_days", "order_anonymize_days"] as const
export type SettingKey = (typeof SETTING_KEYS)[number]

export type BusinessSettings = {
  order_cancel_days: number
  order_anonymize_days: number
}

export const DEFAULT_SETTINGS: BusinessSettings = {
  order_cancel_days: 7,
  order_anonymize_days: 90,
}

const SCHEMAS: Record<SettingKey, z.ZodNumber> = {
  order_cancel_days: z.number().int().min(1).max(90),
  order_anonymize_days: z.number().int().min(30).max(365),
}

export function validateSettingValue(
  key: SettingKey,
  value: unknown,
): { ok: true; value: number } | { ok: false; message: string } {
  const result = SCHEMAS[key].safeParse(value)
  if (!result.success) {
    return {
      ok: false,
      message:
        key === "order_cancel_days"
          ? "Le délai d'annulation doit être compris entre 1 et 90 jours."
          : "Le délai d'anonymisation doit être compris entre 30 et 365 jours.",
    }
  }
  return { ok: true, value: result.data }
}

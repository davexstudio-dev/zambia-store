export const SAV_STATUSES = ["ouverte", "en_cours", "resolue"] as const
export type SavStatus = (typeof SAV_STATUSES)[number]

export type SavAuthorRole = "client" | "admin"

const ALLOWED_TRANSITIONS: Record<SavStatus, readonly SavStatus[]> = {
  ouverte: ["en_cours", "resolue"],
  en_cours: ["resolue"],
  resolue: [],
}

/** Unique source de vérité des transitions d'état SAV. */
export function canTransitionSavStatus(from: SavStatus, to: SavStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export function formatSavNumber(year: number, sequence: number): string {
  return `SAV-${year}-${String(sequence).padStart(4, "0")}`
}

export type SavMessageItem = {
  id: string
  authorRole: SavAuthorRole
  body: string
  createdAt: string
}

export type SavThread = {
  id: string
  savNumber: string
  subject: string
  orderNumber: string | null
  status: SavStatus
  messages: SavMessageItem[]
  createdAt: string
  updatedAt: string
}

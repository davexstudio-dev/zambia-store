export type SocialPost = {
  id: string
  message: string
  productSlug: string | null
  status: "planifiee" | "publiee_simulee"
  scheduledAt: string
  publishedAt: string | null
}

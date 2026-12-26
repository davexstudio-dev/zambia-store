import type { Locale } from "@/lib/i18n/config"

export type BlogPost = {
  slug: string
  title: string
  summary: string
  body: string
  publishedAt: string
}

const POSTS: Record<Locale, readonly BlogPost[]> = {
  fr: [
    {
      slug: "choisir-son-grammage-coton",
      title: "Comment choisir le grammage de son tee-shirt",
      summary: "Comprendre la différence entre coton 180, 240 et 280 g/m² au quotidien.",
      body: "Le grammage mesure le poids d'un mètre carré de tissu. Un coton 180 g/m² reste léger et respirant par forte chaleur, idéal en coupe classique. Le 240 g/m² apporte davantage de tenue sans rigidité, tandis que le 280 g/m² structure parfaitement une coupe oversize.",
      publishedAt: "2026-12-20",
    },
    {
      slug: "entretien-teintes-intenses",
      title: "Préserver les teintes intenses lavage après lavage",
      summary: "Trois gestes simples pour garder l'éclat des couleurs validées.",
      body: "Lavez vos tee-shirts sur l'envers à 30 °C avec des couleurs similaires. Évitez l'exposition prolongée au soleil direct pendant le séchage : l'ombre préserve mieux la profondeur des pigments. Un repassage doux sur l'envers suffit à lisser la fibre.",
      publishedAt: "2026-12-24",
    },
  ],
  en: [
    {
      slug: "choisir-son-grammage-coton",
      title: "How to choose your t-shirt fabric weight",
      summary: "Understanding the difference between 180, 240, and 280 gsm cotton.",
      body: "Fabric weight measures grams per square meter. A 180 gsm cotton stays light and breathable in warm weather, great for a classic cut. At 240 gsm, the tee gains structure without stiffness, while 280 gsm gives oversize cuts a crisp drape.",
      publishedAt: "2026-12-20",
    },
    {
      slug: "entretien-teintes-intenses",
      title: "Keep deep shades vibrant wash after wash",
      summary: "Three simple care habits to protect validated dye colors.",
      body: "Wash your tees inside out at 30 °C with similar colors. Avoid prolonged direct sunlight when drying: shade preserves pigment depth far better. Light ironing inside out is enough to keep the knit smooth.",
      publishedAt: "2026-12-24",
    },
  ],
}

export function listBlogPosts(locale: Locale): readonly BlogPost[] {
  return POSTS[locale]
}

export function getBlogPostBySlug(slug: string, locale: Locale): BlogPost | null {
  return POSTS[locale].find((post) => post.slug === slug) ?? null
}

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
      slug: "tee-shirts-unis",
      title: "Pourquoi le tee-shirt uni reste la pièce de base",
      summary: "Une seule couleur, beaucoup de tenues : comment choisir la sienne.",
      body: "Un tee-shirt d'une seule couleur s'accorde avec presque tout. Les teintes profondes habillent une soirée, les teintes claires restent fraîches en journée. Commencez par une couleur que vous portez déjà souvent, puis ajoutez une teinte vive pour relever une tenue neutre.",
      publishedAt: "2026-12-26",
    },
    {
      slug: "classique-ou-oversize",
      title: "Classique ou oversize : quelle coupe choisir",
      summary: "La coupe droite suit le corps, l'oversize laisse de l'ampleur.",
      body: "La coupe classique tombe près du corps sans serrer : elle se glisse sous une veste et convient au travail. La coupe oversize a les épaules tombantes et plus de longueur : elle se porte seule, avec un bas ajusté pour équilibrer la silhouette. En cas d'hésitation, gardez votre taille habituelle : l'ampleur est déjà prévue dans le patron.",
      publishedAt: "2026-12-26",
    },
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
      slug: "tee-shirts-unis",
      title: "Why the plain t-shirt stays the base piece",
      summary: "One colour, many outfits: how to pick yours.",
      body: "A single-colour t-shirt goes with almost anything. Deep shades dress up an evening, light shades stay fresh during the day. Start with a colour you already wear often, then add a bright one to lift a neutral outfit.",
      publishedAt: "2026-12-26",
    },
    {
      slug: "classique-ou-oversize",
      title: "Classic or oversize: which cut to choose",
      summary: "A regular cut follows the body, oversize gives room.",
      body: "The classic cut sits close without pulling: it slips under a jacket and works at the office. The oversize cut has dropped shoulders and more length: wear it on its own with a fitted bottom to balance the shape. If in doubt keep your usual size, the room is already in the pattern.",
      publishedAt: "2026-12-26",
    },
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

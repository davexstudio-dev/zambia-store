/** Données fictives du prototype d'accueil, calquées sur le catalogue DÉMO (mêmes adresses). */
export const PROTOTYPE_COLORS = [
  { id: "noir", hex: "#090909", label: "Noir profond" },
  { id: "blanc", hex: "#F4F1E8", label: "Blanc coton" },
  { id: "rouge", hex: "#B3261E", label: "Rouge latérite" },
  { id: "bleu", hex: "#1F4E79", label: "Bleu lagune" },
] as const

export const PROTOTYPE_PRODUCTS = [
  {
    slug: "tee-uni-classique",
    cut: "Classique",
    styleId: "classique",
    name: "Tee-shirt Uni Classique",
    description: "Coupe droite polyvalente, coton respirant pensé pour le quotidien.",
    fit: "Droite, près du corps",
    material: "Coton 180 ou 240 g/m²",
    sizes: "S à XXL",
    price: 8_500,
  },
  {
    slug: "tee-oversize-epais",
    cut: "Oversize",
    styleId: "oversize",
    name: "Tee-shirt Oversize Épais",
    description: "Épaules tombantes et grammage généreux pour un tombé structuré.",
    fit: "Ample, épaules tombantes",
    material: "Coton 240 ou 280 g/m²",
    sizes: "M à XXL",
    price: 12_000,
  },
  {
    slug: "tee-col-v-leger",
    cut: "Col V",
    styleId: "col_v",
    name: "Tee-shirt Léger Col Rond ou V",
    description: "Uni et léger, en coton, polyester, lin ou coton stretch.",
    fit: "Légère, col dégagé",
    material: "Coton, polyester, lin ou stretch",
    sizes: "XS à XXXL",
    price: 9_000,
  },
  {
    slug: "polo-uni",
    cut: "Polo",
    styleId: "polo",
    name: "Polo Uni",
    description: "Polo en maille piquée, col côtelé et deux boutons.",
    fit: "Droite, col côtelé",
    material: "Maille piquée 220 g/m²",
    sizes: "XS à XXXL",
    price: 11_000,
  },
] as const

export const PROTOTYPE_POSTS = [
  {
    slug: "classique-ou-oversize",
    title: "Classique ou oversize : quelle coupe choisir",
    summary: "La coupe droite suit le corps, l'oversize laisse de l'ampleur.",
  },
  {
    slug: "choisir-son-grammage-coton",
    title: "Comment choisir le grammage de son tee-shirt",
    summary: "Comprendre la différence entre coton 180, 240 et 280 g/m² au quotidien.",
  },
  {
    slug: "entretien-teintes-intenses",
    title: "Préserver les teintes intenses lavage après lavage",
    summary: "Trois gestes simples pour garder l'éclat des couleurs validées.",
  },
] as const

import type { Locale } from "./config"

export type Dictionary = {
  brand: string
  tagline: string
  heroLead: string
  home: {
    shop: string
    howTitle: string
    steps: readonly { title: string; body: string }[]
    blog: string
    studio: string
  }
  nav: {
    home: string
    trackOrder: string
    support: string
    cart: string
    menu: string
    admin: string
    musicToggle: string
    catalogue: string
  }
  footer: {
    copyright: string
    trackOrder: string
    support: string
    demoNotice: string
  }
  auth: {
    title: string
    subtitle: string
    emailLabel: string
    passwordLabel: string
    submit: string
    submitting: string
    invalidCredentials: string
    rateLimited: string
    signOut: string
  }
}

const FR_DICTIONARY: Dictionary = {
  brand: "ZAMBIA STORE",
  tagline: "Boutique de tee-shirts : unis classiques et oversize.",
  heroLead: "Teintes validées, confection soignée, commande sans compte.",
  home: {
    shop: "Voir le catalogue",
    howTitle: "Comment commander",
    steps: [
      { title: "Composez", body: "Couleur, coupe, matière, taille et quantité." },
      {
        title: "Payez à part",
        body: "Wave, Orange Money, MTN MoMo ou virement, puis envoyez la preuve.",
      },
      { title: "Suivez", body: "Avec votre numéro de commande et votre code secret." },
    ],
    blog: "Lire le blog",
    studio: "Studio créatif",
  },
  nav: {
    home: "Accueil",
    trackOrder: "Suivre ma commande",
    support: "SAV",
    cart: "Panier",
    menu: "Menu",
    admin: "Administration",
    musicToggle: "Lecteur audio (muet par défaut)",
    catalogue: "Catalogue",
  },
  footer: {
    copyright: "ZAMBIA STORE — Tous droits réservés.",
    trackOrder: "Suivre ma commande",
    support: "Service après-vente (SAV)",
    demoNotice: "Les données marquées DÉMO sont fictives. Aucun paiement en ligne n'est débité.",
  },
  auth: {
    title: "Connexion administrateur",
    subtitle: "Accès réservé au compte autorisé (Supabase Auth).",
    emailLabel: "Adresse e-mail",
    passwordLabel: "Mot de passe",
    submit: "Se connecter",
    submitting: "Connexion…",
    invalidCredentials: "Identifiants invalides ou compte non autorisé.",
    rateLimited: "Trop de tentatives. Réessayez plus tard.",
    signOut: "Se déconnecter",
  },
}

const EN_DICTIONARY: Dictionary = {
  brand: "ZAMBIA STORE",
  tagline: "T-shirt store: classic plain and oversize cuts.",
  heroLead: "Validated shades, careful craft, guest checkout.",
  home: {
    shop: "Browse the catalog",
    howTitle: "How to order",
    steps: [
      { title: "Configure", body: "Colour, cut, fabric, size and quantity." },
      {
        title: "Pay outside the site",
        body: "Wave, Orange Money, MTN MoMo or bank transfer, then send the proof.",
      },
      { title: "Track", body: "With your order number and your secret code." },
    ],
    blog: "Read the blog",
    studio: "Creative studio",
  },
  nav: {
    home: "Home",
    trackOrder: "Track my order",
    support: "Support",
    cart: "Cart",
    menu: "Menu",
    admin: "Admin",
    musicToggle: "Audio player (muted by default)",
    catalogue: "Catalog",
  },
  footer: {
    copyright: "ZAMBIA STORE — All rights reserved.",
    trackOrder: "Track my order",
    support: "After-sales support",
    demoNotice: "Data marked DEMO is fictional. No online payment is charged.",
  },
  auth: {
    title: "Admin sign in",
    subtitle: "Restricted to the authorized account (Supabase Auth).",
    emailLabel: "Email address",
    passwordLabel: "Password",
    submit: "Sign in",
    submitting: "Signing in…",
    invalidCredentials: "Invalid credentials or unauthorized account.",
    rateLimited: "Too many attempts. Please try again later.",
    signOut: "Sign out",
  },
}

const DICTIONARIES: Record<Locale, Dictionary> = {
  fr: FR_DICTIONARY,
  en: EN_DICTIONARY,
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale]
}

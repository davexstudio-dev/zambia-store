# ZAMBIA STORE

Boutique en ligne de tee-shirts personnalisables (unis classiques et oversize), projet du test TECHUNIV.
Livraison prévue le samedi 9 janvier 2027 à 10 h (Abidjan).

La boutique est en cours de construction : le socle technique, le design system et une maquette de l'administration existent ; les parcours d'achat ne sont pas encore développés (voir le tableau des fonctions).

## Technologies

- Next.js 16 (App Router) et TypeScript, `cacheComponents` actif
- Tailwind CSS 4 et shadcn (preset `bQrg5vGkK` : style Lyra, Base UI, icônes Hugeicons, police Montserrat)
- pnpm, Biome (lint et format), zod (validation), varlock (variables d'environnement)
- Supabase (clients navigateur et serveur prêts, pas encore utilisés par une fonction)
- Playwright (parcours de bout en bout), GitHub Actions (CI), CodeQL
- Déploiement sur Vercel

## Installation et exécution

```bash
pnpm install
# Créer .env.local avec les variables décrites dans .env.schema.
# ADMIN_EMAIL est obligatoire (e-mail de l'unique compte Supabase Auth autorisé).
pnpm env:check   # valide les variables
pnpm dev
```

Pour un contrôle local sans compte configuré, définir `ADMIN_EMAIL=admin@example.com` dans l'environnement du processus avant `pnpm env:check`, `pnpm typecheck` ou `pnpm build`. Sous PowerShell : `$env:ADMIN_EMAIL = "admin@example.com"`. Cette valeur est réservée aux tests ; la CI fournit sa propre valeur factice. Varlock régénère `env.d.ts`, qui est ignoré par Git.

Le site tourne sur http://localhost:3000, l'administration (maquette) sur `/admin` et le design system sur `/design-system`.

| Commande | Rôle |
| --- | --- |
| `pnpm lint`, `pnpm lint:fix` | Contrôle et correction Biome |
| `pnpm typecheck` | Types (`next typegen && tsc --noEmit`) |
| `pnpm check:contrast` | Contrastes WCAG des jetons de couleur |
| `pnpm build` | Build de production |
| `pnpm test:e2e` | Parcours Playwright (après `pnpm exec playwright install chromium` et `pnpm build`) |

## Tests et sécurité

La CI exécute : qualité (lint, types, contrastes), build, parcours E2E sur Chromium (ordinateur et mobile), audit des dépendances (`pnpm audit --audit-level=high`) et CodeQL, puis un verrou « CI OK ». Il n'existe pas encore de tests unitaires ni d'intégration (Vitest et PGlite sont prévus au ticket #3). « Testé » désigne donc aujourd'hui ces étapes de CI.

## Fonctions

| Fonction | État |
| --- | --- |
| Socle : Next.js, CI, variables validées (varlock), clients Supabase | Réalisé |
| Design system : jetons de `DESIGN.md`, atomes shadcn, page `/design-system` | Réalisé |
| Administration : tableau de bord de démonstration, sans connexion, chiffres fictifs (badge DÉMO) | Réalisé (maquette) |
| Authentification de l'administration, base de données, API | À développer |
| Catalogue, fiche produit, configurateur, prix total | À développer |
| Couleurs et appellations commerciales validées dans l'administration | À développer |
| Panier, commande, instructions de paiement, reçu PDF | À développer |
| Preuve de paiement, suivi de commande, validation par l'administrateur | À développer |
| Service après-vente | À développer |
| Notifications par e-mail | À développer |
| Multilingue, lecteur de musique, blog, étude de consommation, carte de félicitations | À développer |
| Vue 3D | À développer |
| Essayage, photo en vidéo, designs générés, publication sur les réseaux | Simulés et documentés (à développer) |

Les fonctions « À développer » sont toutes prévues dans les tickets de [`docs/tickets`](docs/tickets/README.md). Les données de démonstration (chiffres du tableau de bord, produits, numéros de paiement) sont signalées « DÉMO » dans l'interface. Aucun stock n'est géré : un produit est actif ou non.

## Documentation

- [`docs/spec.md`](docs/spec.md) : spécification complète, avec amendements et état au 26 décembre 2026 (issue [#1](https://github.com/davexstudio-dev/zambia-store/issues/1)).
- [`docs/tickets`](docs/tickets/README.md) : tickets enfants (#3 à #13), dans l'ordre de réalisation.
- [`DESIGN.md`](DESIGN.md) : charte (couleurs, contrastes, registres shadcn autorisés).
- [`docs/design-system.md`](docs/design-system.md) : niveaux d'atomic design et règles des composants.
- [`GLOSSARY.md`](GLOSSARY.md) : vocabulaire métier.

Les croquis du client n'ont pas été fournis : le parcours est déduit de l'énoncé et de la page mobile de référence.

## Choix de conception

- Une seule application Next.js, administration sous `/admin`.
- Aucun secret dans le dépôt : les clés vont dans `.env.local` en local et dans les variables d'environnement de Vercel.
- Chaque fonction est réelle ou simulée, et le dit dans l'interface, le code et ce README.

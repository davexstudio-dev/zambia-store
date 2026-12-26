# ZAMBIA STORE

Boutique en ligne de tee-shirts personnalisables (unis classiques et oversize), projet du test TECHUNIV.
Livraison prévue le samedi 9 janvier 2027 à 10 h (Abidjan).

- **Dépôt GitHub** : https://github.com/davexstudio-dev/zambia-store
- **Déploiement** : Vercel (aperçu par PR, production à la fusion)

## Technologies et architecture

- **Next.js 16** (App Router, `cacheComponents`, `partialPrefetching`, `src/proxy.ts` pour la négociation `fr`/`en` et la garde optimiste `/admin`)
- **TypeScript**, **Tailwind CSS 4** et **shadcn** (style Lyra, Base UI, icônes Hugeicons, police Montserrat, thème clair unique)
- **oRPC** contract-first (`src/server/contract/` et `src/server/router.ts`)
- **Drizzle ORM** sur Postgres Supabase (16 tables, migrations versionnées dans `drizzle/`) + **PGlite** en mémoire pour les tests d'intégration
- **Supabase Auth** (unique compte `ADMIN_EMAIL`, adaptateur mémoire pour les tests)
- **Zustand** (panier persistant, coffre local, préférence audio) et **pdf-lib** (reçu PDF)
- **Three.js** chargé paresseusement via `next/dynamic` (`ssr: false`) avec repli 2D
- **Resend** (adaptateur HTTP REST via `fetch`, modes `sandbox` et `live`, modèles FR/EN sans code de suivi)
- **pnpm**, **Biome**, **zod**, **varlock** (`.env.schema`), **Vitest**, **Playwright**, **GitHub Actions**, **CodeQL**

### ADR

1. [0001-orpc-contract-first.md](docs/adr/0001-orpc-contract-first.md)
2. [0002-drizzle-sur-supabase.md](docs/adr/0002-drizzle-sur-supabase.md)
3. [0003-charte-theme-clair.md](docs/adr/0003-charte-theme-clair.md)
4. [0004-paiement-hors-site-avec-preuve.md](docs/adr/0004-paiement-hors-site-avec-preuve.md)
5. [0005-reel-vs-simule.md](docs/adr/0005-reel-vs-simule.md)

## Installation et variables d'environnement

```bash
pnpm install
# Créer .env.local avec les variables décrites dans .env.schema.
# ADMIN_EMAIL est obligatoire (e-mail de l'unique compte Supabase Auth autorisé).
pnpm env:check
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Pour un contrôle local sans compte configuré :

```powershell
$env:ADMIN_EMAIL = "admin@example.com"
pnpm env:check
pnpm typecheck
pnpm build
```

| Commande | Rôle |
| --- | --- |
| `pnpm lint`, `pnpm lint:fix` | Contrôle et correction Biome |
| `pnpm typecheck` | Types (`next typegen && tsc --noEmit`) |
| `pnpm check:contrast` | Contrastes WCAG des 18 couples (dont tranches graphiques) |
| `pnpm test`, `pnpm test:unit`, `pnpm test:integration` | Tests unitaires et d'intégration (PGlite) |
| `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:seed` | Migrations Drizzle et graines démo idempotentes |
| `pnpm build` | Build de production Next.js 16 |
| `pnpm test:e2e` | Parcours Playwright Chromium (ordinateur et mobile) |

## État des fonctions

| Fonction | État | Badge |
| --- | --- | --- |
| Socle : Next.js 16, CI, varlock (`ADMIN_EMAIL`), Drizzle, PGlite, oRPC, `/api/health`, routage `[locale]` (`fr`/`en`) | Réalisé | — |
| Authentification `/admin` (Supabase Auth + port mémoire), journal d'audit, `PublicTemplate` | Réalisé | — |
| Couleurs et appellations commerciales multilingues (`/admin/couleurs`, validation, retrait, historique) | Réalisé | — |
| Catalogue, fiche produit mobile, configurateur 2 vitesses, module de prix pur | Réalisé | `DÉMO` (produits fictifs) |
| Vue 3D Three.js à la demande (`next/dynamic`, détection WebGL / `saveData` / `prefers-reduced-motion`) | Réalisé | — |
| Panier persistant, commande idempotente, coffre local, instructions paiement, reçu PDF (`pdf-lib`) | Réalisé | `DÉMO` (coordonnées fictives) |
| Preuves de paiement (URL signée port, magic-bytes PDF/PNG/JPEG/WEBP, refus SVG), frise 3 étapes, régénération code | Réalisé | — |
| Service après-vente (SAV) public et administration | Réalisé | — |
| File de tâches Postgres (`runDueJobs()`, cron `CRON_SECRET`, backoff, verrou périmé) et paramètres métier | Réalisé | — |
| E-mails transactionnels FR/EN (Resend, mode `sandbox`/`live`, adresses masquées, aucun code secret) | Réalisé | — |
| Lecteur audio ambiant discret (Web Audio API CC0, muet par défaut, préférence persistée) | Réalisé | — |
| Blog FR/EN, étude de consommation anonyme (API + agrégation admin), carte de félicitations PNG (`next/og`) | Réalisé | — |
| Designs POD procéduraux (favoris locaux), aperçu publication sociale, photo vers vidéo | Simulé | `SIMULÉ` |
| Application des migrations sur Supabase distant, vérification domaine Resend et variables Vercel | Action propriétaire | — |

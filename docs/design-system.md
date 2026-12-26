# Design system ZAMBIA STORE

Basé sur shadcn/ui (preset `bQrg5vGkK` : Base UI, style Lyra, Hugeicons, Montserrat), adapté aux jetons de `DESIGN.md` (section 6) et organisé en design atomique. Même organisation que techuniv.

## Niveaux

| Niveau | Dossier | Rôle |
| --- | --- | --- |
| Atomes | `src/components/atoms` | Éléments de base installés par la CLI shadcn (alias `ui`) et `TransparencyBadge` (badge DÉMO). |
| Molécules | `src/components/molecules` | Quelques atomes pour une fonction simple : `Showcase`, `Brand`, `Delta`, `NavGroup`, `NavUser`, `QuickActions`, `BlurText` (`@react-bits`). |
| Organismes | `src/components/organisms` | Sections autonomes : tableau de bord (`@efferd/dashboard-4`), barre latérale, en-tête, `design-system-content`. |
| Gabarits | `src/components/templates` | Mise en page : `app-shell` (`@efferd/app-shell-3`), `design-system-template`. |
| Pages | `src/app` | `/design-system` (noindex), `/admin` (tableau de bord, badge DÉMO). |

## Règles

- Les imports vont toujours vers le bas : un atome n'importe pas une molécule, une molécule pas un organisme.
- Couleurs et rayons par les jetons sémantiques, jamais de valeur en dur. `--primary` (jaune-vert) seulement en surface pleine ; pour un lien, une bordure ou un texte : `--accent-ink`.
- Thème clair unique : pas de `.dark`.
- Atomes : `pnpm dlx shadcn@latest add <nom>`. L'alias `ui` pointe sur `src/components/atoms`. On ne modifie un atome que pour une raison de design commune (exemple fait : le variant `link` de `Button` utilise `text-accent-ink`).
- Blocs de registre : à ranger par niveaux après installation, imports corrigés, textes en français, couleurs remplacées par les jetons, logo et données de démonstration retirés (badge `DÉMO` tant que les chiffres sont fictifs).
- Lint : Biome ; le code généré (`atoms/**`, `BlurText`, `app-sidebar`) a des règles assouplies dans `biome.json` (`overrides`).

## Registres

Déclarés dans `components.json` : `@shadcnblocks`, `@react-bits`, `@reui`, `@shadcndesign`, `@beste-ui`, `@shadcnstore`, `@arc`, `@efferd`. Voir `DESIGN.md` section 8 pour le statut de chacun, la gratuité des blocs `@efferd` et l'incompatibilité Radix des blocs `@shadcnblocks`.

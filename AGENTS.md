<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Agent skills

### Issue tracker

Les tickets vivent dans les GitHub Issues de davexstudio-dev/zambia-store (créées via `gh api` dans les sessions cloud). Voir `docs/agents/issue-tracker.md`.

### Triage labels

Vocabulaire par défaut : bug, enhancement, needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. Voir `docs/agents/triage-labels.md`.

### Domain docs

Contexte unique : un `GLOSSARY.md` à la racine et les ADR dans `docs/adr/`. Voir `docs/agents/domain.md`.

### External peers

Mode `host-only` : aucun pair externe, tout reste dans la session. Voir `docs/agents/cross-model.json`.

## Outils

Gestionnaire de paquets : **pnpm** (jamais npm). Lint et format : **Biome** (`biome.json`). Variables d'environnement : **varlock** (schéma dans `.env.schema`, `pnpm env:check` pour valider). Validation des données : **zod**.

## Lint

Après toute modification, lancer `pnpm lint` (ou `pnpm lint:fix` pour corriger et formater) et corriger toutes les erreurs.

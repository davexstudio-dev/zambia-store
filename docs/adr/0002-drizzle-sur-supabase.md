# 0002. Drizzle ORM sur Supabase Postgres (et PGlite en test)

## Contexte

Les commandes, preuves, tâches différées, appellations de couleurs et compteurs de limitation de débit exigent un schéma relationnel typé, des migrations versionnées et des tests rapides sans base distante.

## Décision

On utilise Drizzle ORM (`drizzle-orm`, `drizzle-kit`) sur Postgres Supabase en production, et PGlite (`@electric-sql/pglite`) en mémoire pour exécuter les mêmes migrations lors des tests d'intégration. Les schémas de modules sont réexportés depuis `src/db/schema.ts`.

## Conséquences

- Aucun test CI ne dépend d'un accès réseau Supabase.
- Les commandes `pnpm db:migrate` et `pnpm db:seed` sont explicites.

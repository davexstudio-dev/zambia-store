# 0001. oRPC contract-first pour l'API

## Contexte

L'API de ZAMBIA STORE doit être définie par contrat avant son implémentation, avec validation Zod, erreurs typées et middlewares communs (limitation de débit, authentification administrateur).

## Décision

On utilise oRPC (`@orpc/contract`, `@orpc/server`, `@orpc/client`). Les contrats partagés et les erreurs communes vivent dans `src/server/contract/base.ts`. Les échecs de schéma Zod renvoient nativement `BAD_REQUEST` (400).

## Conséquences

- Le contrat est écrit et relu avant l'implémentation.
- Les tests d'intégration appellent le routeur oRPC en processus avec un contexte en mémoire et PGlite.

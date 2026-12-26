# #13 [11/11] Priorités 2 et 3 : musique, blog, étude, carte, fonctions simulées, livrables

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/13
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #6, #8, #11

## What to build

Les fonctions complémentaires et les livrables finaux du test TECHUNIV. Premier ticket coupé en cas de manque de temps pour la partie priorité 3.

## Acceptance criteria

- [ ] Lecteur de musique réel (lecture, pause, coupure, volume), muet par défaut, préférence retenue, monté dans le layout racine, discret dans l'en-tête ; morceaux CC0 avec auteur et licence au README.
- [ ] Blog FR et EN (au moins deux articles) ; étude de consommation non bloquante (une question « occasion » à la validation ou à la confirmation, tiroir facultatif de trois questions), consultation groupée côté administration ; **carte de félicitations** par motivation, générée avec `next/og` (ImageResponse) et téléchargeable en PNG.
- [ ] Priorité 3 marquée SIMULÉ (badge et phrase d'explication) : designs POD procéduraux avec favoris réels, aperçu de publication sociale programmée (tâche `runDueJobs()`), photo vers vidéo ; aucun appel à un réseau social.
- [ ] Badges DÉMO et SIMULÉ distincts, présents partout où ils s'appliquent.
- [ ] Captures Playwright à 390 px, test de fumée du parcours de commande lancé localement, README final : technologies, architecture et ADR, installation et variables, tableau réalisé / simulé / partiel / à développer, liens GitHub et Vercel.

## Seams

Le routeur oRPC appelé en processus avec un contexte en mémoire (base PGlite avec les migrations Drizzle de production), sauf mention contraire. Voir « Testing Decisions » de #1.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

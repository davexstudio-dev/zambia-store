# #11 [9/11] File de tâches Postgres et paramètres métier du back-office

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/11
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #9

## What to build

Les opérations différées (expiration, anonymisation, publications simulées) tournent dans une file Postgres fiable, et l'administrateur règle les deux délais.

## Acceptance criteria

- [ ] Table jobs : type, charge utile validée par Zod (identifiants seulement), état (en attente, en cours, réussie, échouée, abandonnée), tentatives, échéance, verrou daté, dernière erreur nettoyée, clé d'idempotence unique.
- [ ] Interface du module : ajouter une tâche (dans la transaction de l'appelant), **`runDueJobs()`** (horloge injectée, limite de durée), relancer une tâche abandonnée. Réservation FOR UPDATE SKIP LOCKED, attente exponentielle, verrou périmé récupéré.
- [ ] **`after()` appelle `runDueJobs()` directement en processus** (jamais de `fetch` vers la route HTTP, bloqué par la protection des aperçus Vercel) ; la route protégée par CRON_SECRET sert au cron quotidien ; le bouton « Traiter maintenant » appelle la même fonction ; `vercel.json` déclare le cron.
- [ ] Types : expiration d'une commande (7 jours sans preuve acceptée ni en attente, jamais pour « en suivi »), anonymisation d'une commande annulée (90 jours), publication sociale simulée.
- [ ] Paramètres : registre fermé de clés typées (délai d'annulation 1 à 90 jours, défaut 7 ; délai d'anonymisation 30 à 365, défaut 90), validation Zod, journal d'audit, refus de toute valeur ressemblant à un secret, API publique limitée aux clés publiques ; écran « Paramètres » (coupable en dernier : les délais deviennent alors des constantes documentées).
- [ ] Écran d'administration des tâches (filtres, dernière erreur, relance).
- [ ] Tests : expiration à l'échéance, refus d'expirer une commande « en suivi », reprise avec attente puis abandon, verrou périmé, unicité par clé, refus sans secret, délai modifié pris en compte à l'exécution suivante.

## Seams

Le routeur oRPC appelé en processus avec un contexte en mémoire (base PGlite avec les migrations Drizzle de production), sauf mention contraire. Voir « Testing Decisions » de #1.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

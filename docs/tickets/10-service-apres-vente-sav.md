# #10 [8/11] Service après-vente (SAV)

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/10
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #4

## What to build

La cliente ouvre et suit une demande SAV ; l'administrateur répond jusqu'à résolution.

## Acceptance criteria

- [ ] Point de contact SAV visible dans l'en-tête, le menu mobile et le pied de page (pas de bulle flottante).
- [ ] Création d'une demande (objet, message, numéro de commande facultatif, e-mail facultatif) : numéro de demande SAV-… et code de suivi SAV secret (haché, temps constant) ; limitation de débit.
- [ ] Consultation par numéro et code : fil de messages et état (ouverte, en cours, résolue) ; la cliente peut répondre.
- [ ] Administration : liste, réponse dans le fil, changement d'état, journal d'audit ; un seul module porte les transitions d'état.
- [ ] Tests API : accès par numéro et code, refus d'un mauvais code, garde admin.

## Seams

Le routeur oRPC appelé en processus avec un contexte en mémoire (base PGlite avec les migrations Drizzle de production), sauf mention contraire. Voir « Testing Decisions » de #1.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

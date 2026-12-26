# #5 [3/11] Couleurs et appellations commerciales multilingues

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/5
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #4

## What to build

L'administrateur définit des couleurs avec une appellation commerciale par langue et la valide avant publication ; la cliente ne voit que des appellations validées.

## Acceptance criteria

- [ ] Une couleur a une teinte technique et, par langue, une appellation avec statut proposée, validée ou retirée et historique (auteur, date) ; modification d'une appellation renvoyée en validation.
- [ ] Écrans d'administration : création, modification, validation, retrait, historique ; chaque décision va au journal d'audit.
- [ ] Les API publiques ne renvoient que les appellations validées ; une couleur sans appellation validée dans la langue demandée n'est pas proposée.
- [ ] Pastille de couleur (atome) et sélecteur de couleur avec appellation (molécule) créés avec leurs tests.
- [ ] Tests du seam API : invisibilité d'une appellation non validée, refus sans session admin.

## Seams

Le routeur oRPC appelé en processus avec un contexte en mémoire (base PGlite avec les migrations Drizzle de production), sauf mention contraire. Voir « Testing Decisions » de #1.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

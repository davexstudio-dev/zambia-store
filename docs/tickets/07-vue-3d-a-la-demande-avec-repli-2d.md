# #7 [5/11] Vue 3D à la demande avec repli 2D

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/7
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #6

## What to build

La cliente peut activer une vue 3D du vêtement (Three.js) sans dégrader le chargement de la fiche produit.

## Acceptance criteria

- [ ] 0 octet de Three.js dans le bundle initial de la route de la fiche produit (vérifié sur la sortie de `next build`).
- [ ] Le module est chargé par `next/dynamic` (ssr: false) uniquement au clic sur « Activer la vue 3D », après détection de WebGL et de `navigator.connection?.saveData` ; sinon, repli 2D avec message.
- [ ] Modèle simplifié paramétré par couleur, style et matière ; grammage affiché par matière ; mention que le rendu est un modèle simplifié et non un scan du produit réel.
- [ ] Respect de prefers-reduced-motion ; test de rendu des deux états (repli et activé, avec doublure de WebGL).
- [ ] Lighthouse mobile de la fiche produit d'au moins 90.

## Seams

Tests de rendu du composant avec doublures de WebGL ; aucune opération serveur.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

# #6 [4/11] Catalogue, fiche produit mobile, configurateur et module de prix

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/6
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #5

## What to build

La cliente parcourt le catalogue, ouvre une fiche produit mobile (2D multi-angles), configure couleur, taille, matière, style, quantité et voit le prix total en FCFA, y compris en commande groupée.

## Acceptance criteria

- [ ] Relevé de la fiche mobile de référence (PSG collector, maison-du-foot.com) consigné dans DESIGN.md (hauteur de galerie, position du prix, sélecteurs de taille rectangulaires, barre sticky basse) avant de construire la fiche.
- [ ] Administration du catalogue : créer, modifier, publier et dépublier des produits ; produits de démo marqués DÉMO ; graines idempotentes.
- [ ] Catalogue : accueil dynamique, catégories, filtres et tri, prix FCFA sur la carte, PriceFcfa en `tabular-nums`.
- [ ] Module de prix pur (domain.ts) partagé serveur et client : base, supplément matière, supplément style, quantité, somme par lignes ; combinaisons autorisées portées par les données ; erreur typée pour une combinaison inexistante.
- [ ] Galerie 2D vectorielle multi-angles teintée par la couleur et la forme ; aucune dépendance Three.js dans ce ticket.
- [ ] Configurateur à deux vitesses : mode standard par défaut (barre sticky « Prix total FCFA » + « Ajouter au panier », enchaînement d'une autre taille en un tap) et mode « Commande groupée » dans un Sheet bas (lignes couleur validée, taille, quantité, total cumulé, ajout groupé) ; avertissement si la combinaison n'existe pas.
- [ ] Tests : prix (dont tentative de total falsifié, testée au ticket de commande), rendu du configurateur dans les deux modes, accessibilité (axe), couleurs en dur.
- [ ] Lighthouse mobile d'au moins 90 (performance et accessibilité) sur l'accueil et la fiche produit.

## Seams

Le routeur oRPC appelé en processus avec un contexte en mémoire (base PGlite avec les migrations Drizzle de production), sauf mention contraire. Voir « Testing Decisions » de #1.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

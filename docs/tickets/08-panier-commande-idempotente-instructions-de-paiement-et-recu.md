# #8 [6/11] Panier, commande idempotente, instructions de paiement et reçu PDF

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/8
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #6

## What to build

La cliente garde un panier, valide une commande sans compte, reçoit un numéro de commande et un code de suivi, voit comment payer et télécharge son reçu PDF.

## Acceptance criteria

- [ ] Panier persistant sur l'appareil (Zustand) : modifier la quantité, supprimer une ligne, poursuivre ses achats ou commander.
- [ ] Création de commande sans compte (nom, téléphone, adresse ou point de livraison, e-mail facultatif et validé) ; le serveur recalcule le total et ignore celui du navigateur ; les lignes enregistrent prix et libellés (instantané) ; la commande est « reçue ».
- [ ] Idempotence : même clé d'idempotence, une seule commande. Numéro de commande lisible non secret ; code de suivi aléatoire non devinable, stocké haché, comparé en temps constant ; limitation de débit.
- [ ] Écran de confirmation : code à fort contraste, bouton « Copier le code », bouton principal « Télécharger le reçu PDF (avec code et instructions) », lien de suivi pré-rempli ?order=ZB-….
- [ ] **Coffre local** : le numéro de commande, le code de suivi et la date sont mémorisés dans localStorage (store Zustand persisté) ; « Effacer de cet appareil » ; la page de suivi retrouve la commande après le retour de Wave ou Orange Money. Test de rendu.
- [ ] Moyens Wave, Orange Money, MTN MoMo, virement : instructions avec bouton « Copier » (numéro ou IBAN, montant exact, numéro de commande, « Copié ! »), valeurs de démo marquées DÉMO, mention claire qu'aucun paiement n'est débité en ligne.
- [ ] Reçu PDF synchrone généré avec **pdf-lib** (police embarquée), testé sous Vitest (contenu : numéro, code, lignes, total, instructions, mention démo).
- [ ] Consultation de la commande par numéro et code ; les prix ne changent plus après validation.

## Seams

Le routeur oRPC appelé en processus avec un contexte en mémoire (base PGlite avec les migrations Drizzle de production), sauf mention contraire. Voir « Testing Decisions » de #1.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

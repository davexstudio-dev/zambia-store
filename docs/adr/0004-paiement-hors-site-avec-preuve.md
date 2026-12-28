# 0004. Paiement hors site avec dépôt de preuve

## Contexte

La boutique accepte les paiements manuels (Wave, Orange Money, MTN MoMo, virement bancaire) sans passerelle de carte bancaire intégrée.

## Décision

Toute commande est enregistrée sans compte avec un numéro non secret (`ZB-…`) et un code de suivi secret stocké haché. La cliente règle hors site puis dépose une preuve de paiement (en attente, acceptée ou rejetée avec motif), validée dans l'administration.

## Conséquences

- Le reçu PDF récapitule la commande et les instructions, mais ne prouve aucun paiement.
- La validation humaine est tracée dans l'administration.

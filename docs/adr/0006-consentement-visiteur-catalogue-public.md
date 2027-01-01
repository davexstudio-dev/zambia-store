# 0006. Consentement visiteur : seul le catalogue est ouvert avant l'accord

## Contexte

Le site gardait sur l'appareil le panier, les favoris et le code de suivi (secret) sans le demander. Le propriétaire a décidé qu'avant accord, une visiteuse consulte uniquement les produits publics disponibles.

## Décision

- Un bandeau FR/EN, sous l'en-tête et non flottant, propose « Accepter » ou « Seulement le catalogue ».
- La réponse est mémorisée dans `localStorage` et dans un cookie `zambia-consent` (un an). C'est la seule donnée écrite avant accord.
- Accueil, catalogue, fiche produit et blog restent ouverts. Panier, commande, suivi, SAV et studio affichent la demande d'accord à la place de la fonction.
- Sans accord, les magasins persistés n'écrivent rien (`consentStorage`), le cache hors ligne et le service worker ne sont pas installés, et le choix de langue n'écrit pas de cookie.

## Conséquences

- Le verrou protège la mémoire de l'appareil, pas le serveur : les opérations `/rpc` gardent leurs propres contrôles (code secret, limite de débit, origine).
- Après accord, chaque page publique propose « Retirer mon consentement ». Le retrait enregistre le refus (seule donnée conservée), puis efface panier, favoris, coffre local (les codes de suivi sont perdus), préférences audio, copie du catalogue, cookie de langue, Cache Storage et service worker.
- Les autres onglets ouverts apprennent le retrait par l'évènement `storage` et effacent de même. Si `localStorage` est bloqué, la réponse ne vit que dans le cookie et les autres onglets ne la voient qu'au rechargement.

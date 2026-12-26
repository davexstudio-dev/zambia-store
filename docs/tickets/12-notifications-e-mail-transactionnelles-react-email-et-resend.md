# #12 [10/11] Notifications e-mail transactionnelles (React Email et Resend)

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/12
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #9, #10, #11

## What to build

Les clientes (si elles ont donné un e-mail) et l'administrateur reçoivent des messages transactionnels, FR et EN. Ce ticket est le deuxième de l'ordre de coupe : le couper laisse les e-mails à l'administrateur.

## Acceptance criteria

- [ ] Port d'envoi avec adaptateur Resend et adaptateur en mémoire (échec simulable) ; RESEND_API_KEY uniquement dans Vercel ; EMAIL_FROM et EMAIL_MODE (sandbox ou live) non secrets.
- [ ] Modèles React Email FR et EN, une colonne lisible sur mobile, version texte ; événements clientes : commande reçue, preuve reçue, acceptée, rejetée (motif et lien), commande validée, en suivi, annulée, réponse SAV ; administrateur : nouvelle commande, preuve à examiner, nouvelle demande SAV.
- [ ] Chaque notification est une tâche send_email ajoutée dans la transaction du changement d'état, avec clé d'idempotence ; charge utile faite d'identifiants seulement ; erreurs temporaires retentées, permanentes abandonnées.
- [ ] **Le code de suivi n'apparaît jamais dans un e-mail** ; les messages portent le numéro de commande et un lien vers la page de suivi.
- [ ] Table de livraisons (état, identifiant Resend, erreur nettoyée, adresse masquée) et écran d'administration avec relance ; en sandbox, seuls les messages à l'administrateur partent, les autres sont « non envoyés faute de domaine vérifié ».
- [ ] Le mode actif est affiché dans l'administration et dans le README.
- [ ] Tests : une tâche exactement par changement d'état, aucun message sans adresse, langue de la commande, adresse absente des charges utiles et journaux, effacement à l'anonymisation, rendu des modèles.

## Seams

Le routeur oRPC appelé en processus avec un contexte en mémoire (base PGlite avec les migrations Drizzle de production), sauf mention contraire. Voir « Testing Decisions » de #1.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

# #9 [7/11] Preuve de paiement, frise de suivi et validation par l'administrateur

- Issue : https://github.com/davexstudio-dev/zambia-store/issues/9
- État de l'issue au 26 décembre 2026 : ouvert
- Spec parente : [`docs/spec.md`](../spec.md)

## Parent

#1

Bloqué par : #8

## What to build

La cliente envoie une preuve de paiement ; l'administrateur la valide ou la rejette et fait avancer la commande ; la cliente suit trois étapes.

## Acceptance criteria

- [ ] **Envoi direct par URL signée** : une procédure oRPC vérifie le couple (numéro de commande, code de suivi) et la limite de débit puis crée une URL signée à usage unique dans le bucket privé Supabase Storage ; le navigateur envoie le fichier (jusqu'à 5 Mo, sans passer par /rpc) ; confirmProofUpload lit les octets d'en-tête (PDF, PNG, JPEG, WEBP ; **SVG refusé**) et la taille réelle, enregistre la preuve ou supprime l'objet invalide. Repli documenté : plafond ramené à 4 Mo en envoi binaire.
- [ ] Formats et taille annoncés dans l'interface, refus clair ; la preuve n'est visible que de la cliente (avec son code) et de l'administrateur (lien signé de courte durée). Port de stockage avec adaptateur en mémoire pour les tests.
- [ ] Preuve : états en attente, acceptée, rejetée (avec motif) ; un rejet laisse la commande « reçue » et permet un nouvel envoi ; « preuve en attente » affichée en badge sous l'étape « réception ».
- [ ] Machine d'états de commande dans le module commandes (reçue, validée, en suivi, annulée), une seule opération de transition (transaction : transition, historique, audit, tâche de notification prévue au ticket e-mails) ; transitions incohérentes refusées.
- [ ] Administration : liste des commandes (plus anciennes d'abord) avec preuve, validation ou rejet, passage en suivi avec transporteur, numéro et remarque.
- [ ] **Régénération du code de suivi** : opération admin protégée, journalisée, affichant le nouveau code une seule fois ; l'ancien cesse de fonctionner ; tests.
- [ ] Frise de suivi à trois étapes ; « annulée » affichée à part.

## Seams

Le routeur oRPC appelé en processus avec un contexte en mémoire (base PGlite avec les migrations Drizzle de production), sauf mention contraire. Voir « Testing Decisions » de #1.

---
_Découpé depuis la spec #1 (revue du 25 décembre 2026)._

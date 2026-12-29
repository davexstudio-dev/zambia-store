# Glossaire ZAMBIA STORE

Langue du projet : français. Chaque terme a un seul sens ; la colonne « À éviter » liste les synonymes bannis du code, de l'interface et des tickets.

## Commande et suivi

| Terme | Sens | À éviter |
|---|---|---|
| **Commande** | Achat validé par une cliente, sans compte : lignes, total en FCFA, coordonnées, état. | panier validé, achat |
| **Numéro de commande** | Identifiant lisible et **non secret** (`ZB-2026-0001`). Affiché partout (écran, PDF, e-mails, administration) et donné comme motif de virement ou de paiement Mobile Money. | référence, référence de suivi, ID |
| **Code de suivi** | **Secret** remis à la cliente à la validation (écran et reçu PDF), jamais envoyé par e-mail, stocké haché. Avec le numéro de commande, il ouvre le suivi et permet de déposer une preuve. | référence de suivi, mot de passe, token |
| **Coffre local** | Mémoire de l'appareil de la cliente (`localStorage`) qui garde numéro de commande, code de suivi et date des commandes passées sur cet appareil, avec un bouton « Effacer de cet appareil ». Ne remplace pas le code : il le retrouve. | historique de compte, session |
| **Régénération du code de suivi** | Action d'administration journalisée qui remplace le code d'une commande ; le nouveau code est montré une seule fois à l'administrateur, qui le transmet à la cliente après vérification d'identité. | réinitialisation, récupération |
| **Commande groupée** | Commande répartie sur plusieurs lignes d'un même modèle, saisie en une fois dans le configurateur (mode groupé). Chaque ligne a sa couleur, sa matière, sa coupe, sa taille et sa quantité. | multi-commande |
| **État de la commande** | `reçue`, `validée`, `en suivi`, plus l'état terminal `annulée`. | statut (réservé aux appellations) |
| **Étape de suivi** | L'une des trois étapes affichées à la cliente : réception, validation, suivi. | phase |
| **Preuve de paiement** | Capture d'écran ou PDF envoyé par la cliente. A son propre état : en attente, acceptée, rejetée (avec motif). | justificatif, reçu (réservé au PDF de la commande) |
| **Reçu** | PDF de récapitulatif de la commande (numéro, code de suivi, lignes, total, instructions de paiement). Ne prouve aucun paiement. | facture |

## Visite et réseau

| Terme | Sens | À éviter |
|---|---|---|
| **Consentement visiteur** | Accord demandé avant de garder quoi que ce soit sur l'appareil et d'ouvrir panier, commande, suivi, SAV et studio. Sans lui, seul le catalogue des produits publics disponibles est consultable. | cookies (seul), opt-in |
| **Badge réseau** | Mention de l'en-tête, en mot et en icône : « Hors ligne » (l'appareil n'a pas de réseau) ou « Connexion perdue » (le serveur ne répond pas). | bannière d'erreur, statut |
| **Mode hors ligne** | Consultation, sans réseau, des pages publiques et du coffre local déjà chargés. Aucune commande, preuve ni demande SAV n'est envoyée. | mode avion, synchronisation |

## Catalogue

| Terme | Sens | À éviter |
|---|---|---|
| **Produit** | Modèle de vêtement vendu, actif ou non. La catégorie technique `lot` reste masquée du filtre public tant qu'aucun pack pré-composé n'est vendu. | article (sauf « articles de blog ») |
| **Configurateur** | Composant de la fiche produit où la cliente choisit couleur, taille, matière, coupe et quantité. Deux vitesses : standard (une couleur, une taille) et groupé (plusieurs lignes). | personnalisateur |
| **Coupe** | Forme ou encolure du vêtement (`Col rond`, `Col V`, `Oversize`, `Polo`). Terme affiché dans l'interface client (correspond au champ technique `style`). | |
| **Teinte technique** | Valeur hexadécimale d'une couleur. | couleur (seul) |
| **Appellation commerciale** | Nom d'une teinte dans une langue (« rouge turc »). Statut : proposée, validée, retirée. Seules les validées sont publiques. | nom de couleur |

## Contenu, étude et studio

| Terme | Sens | À éviter |
|---|---|---|
| **Studio créatif (simulé)** | Espace public de motifs procéduraux et d'animation photo exécutés dans le navigateur, toujours accompagné du badge `SIMULÉ`. | atelier, studio IA réel |
| **Étude de consommation** | Questionnaire facultatif proposé après commande (occasion, coupe préférée, budget, découverte), sans nom ni coordonnées ; chaque question peut rester sans réponse, occasion comprise. | sondage obligatoire |
| **Coordonnées de paiement** | Numéros Wave, Orange Money, MTN MoMo et IBAN saisis au backoffice, chiffrés en base ; fictifs et marqués DÉMO tant qu'ils manquent. | numéros Vercel |
| **Carte de félicitations** | Visuel affiché après la commande et téléchargeable en image : générique, puis aux couleurs de l'occasion si la cliente en choisit une. | bon de réduction, certificat |

## Après-vente

| Terme | Sens | À éviter |
|---|---|---|
| **Demande SAV** | Échange entre une cliente et l'administrateur après-vente : objet, fil de messages, état (ouverte, en cours, résolue). | ticket, réclamation |
| **Numéro de demande SAV** | Identifiant lisible non secret (`SAV-…`). | référence |
| **Code de suivi SAV** | Secret associé au numéro de demande, même principe que le code de suivi. | |

## Honnêteté réel / simulé

| Terme | Sens | Rendu |
|---|---|---|
| **Démo** | Fonction **réelle**, branchée sur des **données fictives** (produits, numéros Wave, Orange Money, MTN MoMo, RIB). | badge `DÉMO` : icône étiquette, contour pointillé |
| **Simulé** | Fonction **non connectée** à son système externe (publication sociale, photo vers vidéo, designs procéduraux). | badge `SIMULÉ` : icône laboratoire, plus une phrase d'explication au-dessus de la section |

Les deux ne se mélangent jamais : une donnée fictive n'est pas une fonction simulée.

## Technique

- **Tâche** : unité de travail différé dans la file Postgres (`jobs`), idempotente, avec tentatives et échéance.
- **`runDueJobs()`** : l'unique opération qui exécute les tâches échues. Appelée en processus par `after()`, par la route protégée `CRON_SECRET` (cron quotidien) et par le bouton « Traiter maintenant ».
- **Paramètre métier** : valeur modifiable dans l'administration (délai d'annulation, délai d'anonymisation). Les secrets n'en sont jamais.
- **Notification** : e-mail transactionnel envoyé par une tâche `send_email`.
- **Contrat** : description oRPC, écrite avant l'implémentation, de ce qu'une opération attend et renvoie, erreurs comprises.
- **Domaine / serveur** : dans chaque module métier, `domain.ts` est pur (importable côté client) et `server.ts` porte les accès à la base (`server-only`).

# Spécification de ZAMBIA STORE

> Copie versionnée de l'issue [#1](https://github.com/davexstudio-dev/zambia-store/issues/1) au 26 décembre 2026. L'issue reste l'endroit où le suivi se fait ; ce fichier fige l'état de la spec pour la relecture. En cas de contradiction, les sections « Amendements » et « Mise à jour » (en fin de document) prévalent sur le texte qui les précède. Les tickets enfants sont dans [`docs/tickets`](tickets/README.md).

## Problem Statement

ZAMBIA STORE doit être une boutique en ligne de vêtements, surtout de tee-shirts, livrée et déployée sur Vercel le samedi 9 janvier 2027 à 10 h (Abidjan) pour le test TECHUNIV. L'énoncé du 25 décembre 2026 (10 h 49) demande une expérience d'achat personnalisée et interactive : visualiser le vêtement, le personnaliser (taille, couleur, quantité, matière, style), commander, payer hors du site, prouver le paiement, suivre la commande, joindre le service client. S'y ajoutent une administration (validation des appellations commerciales de couleurs avant publication), un site multilingue, une ambiance musicale, un blog, une étude de consommation, une carte de félicitations et des fonctions complémentaires.

Aujourd'hui, le dépôt ne contient qu'une page d'accueil et un squelette `/admin` sans authentification. Les clients du test (TECHUNIV) évaluent le fonctionnement réel des fonctions principales, et font la différence entre ce qui est opérationnel et ce qui est simulé : afficher une simulation comme une vraie fonction est une faute.

Du point de vue d'une cliente ou d'un client en Côte d'Ivoire, qui achète surtout sur téléphone et paie par Wave, Orange Money, MTN MoMo ou virement : il n'existe encore aucun moyen de choisir un tee-shirt, de voir le prix total, de commander, d'envoyer sa preuve de paiement ni de savoir où en est sa commande.

## Solution

Une application Next.js (App Router, TypeScript, Tailwind) qui reprend les conventions du dépôt techuniv, avec une base Postgres hébergée par Supabase, interrogée par Drizzle ORM.

Du point de vue de la cliente ou du client :
- Il parcourt le catalogue sur mobile comme sur ordinateur, ouvre une fiche produit inspirée de la page mobile de maison-du-foot.com, voit le vêtement sous plusieurs angles et en 3D, choisit taille, couleur, matière, style et quantité, et voit le prix total mis à jour.
- Il ajoute au panier, valide la commande sans créer de compte, reçoit un numéro de commande et un code de suivi secret, choisit un moyen de paiement parmi Wave, Orange Money, MTN MoMo et virement, télécharge un récapitulatif PDF avec les instructions de paiement, paie hors du site puis envoie une preuve (capture ou PDF).
- Il suit sa commande en trois étapes (réception, validation, suivi) avec sa référence, contacte le service client et suit sa demande.
- Il peut changer de langue (français, anglais), couper ou lancer la musique, lire le blog, répondre à l'étude de consommation et recevoir une carte de félicitations adaptée à sa motivation.

Du point de vue de l'administrateur (un seul compte, connecté par Supabase Auth) : il gère le catalogue, valide les preuves de paiement, fait avancer les commandes, définit et valide les appellations commerciales de couleurs avant leur publication, répond aux demandes du service client.

La conception a trois règles transversales :
- **Réel ou simulé, toujours dit** : chaque fonction est réelle, ou simulée et signalée comme telle dans l'interface, le code et le README.
- **Données de démo marquées** : produits, prix, numéros de paiement et RIB sont des données de démonstration signalées « démo ».
- **Charte de la référence** : la charte graphique vient de maison-du-foot.com (voir Implementation Decisions).

## User Stories

### Navigation et catalogue
1. En tant que cliente sur mobile, je veux voir la boutique dans une mise en page pensée pour téléphone, afin d'acheter sans zoomer ni faire défiler à l'horizontale.
2. En tant que client sur ordinateur, je veux la même boutique adaptée à un grand écran, afin de comparer plusieurs articles à la fois.
3. En tant que visiteur, je veux une page d'accueil dynamique (nouveautés, catégories, mise en avant), afin de découvrir rapidement l'offre.
4. En tant que visiteur, je veux parcourir des catégories (tee-shirts unis, oversize, polos, autres), afin de trouver le type d'article voulu.
5. En tant que visiteur, je veux filtrer et trier le catalogue (couleur, style, matière, prix), afin de réduire la liste.
6. En tant que visiteur, je veux voir le prix de chaque article en FCFA dès la carte produit, afin de juger sans ouvrir la fiche.
7. En tant que visiteur, je veux ouvrir une fiche produit détaillée (photos, description, matière, grammage, caractéristiques, options), afin de décider en connaissance de cause.
8. En tant que visiteur sur mobile, je veux sur la fiche un bouton d'ajout au panier toujours visible, afin de commander sans remonter la page.
9. En tant que visiteur, je veux que les images se chargent vite et sans saut de mise en page, afin que le site reste fluide avec une connexion mobile limitée.

### Visualisation
10. En tant que cliente, je veux voir le vêtement sous plusieurs angles (face, dos, côté), afin d'apprécier la coupe.
11. En tant que cliente, je veux que le rendu change quand je choisis une couleur ou un style, afin de simuler mon article avant d'acheter.
12. En tant que client, je veux faire tourner une vue 3D du vêtement, afin d'en apprécier le volume et le grammage.
13. En tant que visiteuse, je veux que la vue 3D reste utilisable et lisible sur un téléphone d'entrée de gamme, ou affiche une alternative, afin de ne pas être bloquée.
14. En tant qu'évaluateur, je veux que le README et l'interface indiquent que le rendu est un modèle simplifié et non un scan du produit réel, afin de ne pas être induit en erreur.

### Personnalisation et prix
15. En tant que cliente, je veux choisir une taille de XS à XXXL, afin de commander la bonne taille.
16. En tant que cliente, je veux choisir une couleur par son appellation commerciale validée (par exemple « rouge turc »), afin de reconnaître la teinte voulue.
17. En tant que cliente, je veux choisir la matière (coton, polyester, lin, stretch), afin d'adapter le confort et le prix.
18. En tant que cliente, je veux choisir le style (col V, col rond, oversize, polo), afin d'obtenir la coupe que je veux.
19. En tant que client, je veux régler la quantité avec des boutons plus et moins et une saisie directe, afin de commander plusieurs exemplaires.
20. En tant que client, je veux répartir une commande sur plusieurs tailles et plusieurs couleurs du même modèle, afin de commander pour un groupe en une fois.
21. En tant que client, je veux voir le prix unitaire, le sous-total par ligne et le total de la commande se mettre à jour à chaque changement, afin de savoir ce que je paierai.
22. En tant que client, je veux être averti si une combinaison choisie n'existe pas (par exemple une matière indisponible dans un style), afin de corriger sans erreur à la validation.
23. En tant que client, je veux que le total affiché soit celui facturé, afin de ne pas avoir de surprise.

### Panier et commande
24. En tant que cliente, je veux un panier qui garde mes articles quand je recharge la page ou reviens plus tard sur le même appareil, afin de poursuivre mon achat.
25. En tant que cliente, je veux modifier la quantité ou supprimer une ligne du panier, afin de corriger ma sélection.
26. En tant que cliente, je veux choisir entre poursuivre mes achats et passer commande, afin de gérer une nouvelle commande ou la poursuite de l'actuelle.
27. En tant que cliente, je veux commander sans créer de compte, en donnant mon nom, mon téléphone, mon adresse ou point de livraison, et facultativement mon e-mail, afin d'aller vite et de recevoir des notifications si je le souhaite.
28. En tant que cliente, je veux, à la validation de ma commande, un numéro de commande lisible et un code de suivi secret, afin de la retrouver plus tard.
29. En tant que cliente, je veux consulter ma commande avec son numéro de commande et mon code de suivi, afin de revoir son contenu, son total et son état.
30. En tant que cliente, je veux que les prix de ma commande ne changent plus après validation, même si le catalogue évolue, afin que le total payé reste celui annoncé.

### Paiement et reçu
31. En tant que cliente, je veux choisir Wave, Orange Money, MTN MoMo ou le virement, afin de payer avec le moyen que j'utilise.
32. En tant que cliente, je veux voir pour chaque moyen les instructions précises (numéro ou RIB, montant exact, référence à indiquer), afin de payer hors du site sans erreur.
33. En tant qu'évaluateur, je veux que les numéros et le RIB de démonstration soient signalés « démo » dans l'interface, afin qu'aucun vrai paiement ne soit envoyé par erreur.
34. En tant que cliente, je veux télécharger un récapitulatif ou reçu en PDF (référence, lignes, total, instructions de paiement), afin de payer et de garder une trace.
35. En tant que cliente, je veux envoyer une preuve de paiement (capture d'écran ou PDF) liée à ma commande, afin que ma commande soit validée.
36. En tant que cliente, je veux savoir quels formats et quelle taille de fichier sont acceptés et être prévenue si mon fichier est refusé, afin de corriger tout de suite.
37. En tant que cliente, je veux que ma preuve de paiement ne soit visible que par moi (avec ma référence) et l'administrateur, afin de protéger mes données.
38. En tant que cliente dont la preuve est rejetée, je veux voir le motif et pouvoir en renvoyer une autre, afin de débloquer ma commande ; et, tant que ma preuve est en attente d'examen, voir « preuve en attente » au lieu d'un état trompeur.
39. En tant qu'évaluateur, je veux que le site indique clairement qu'aucun paiement n'est débité en ligne et que la validation est manuelle, afin que ce ne soit pas présenté comme un paiement automatique.

### Suivi et validation
40. En tant que cliente, je veux voir ma commande dans trois étapes (réception, validation, suivi), afin de comprendre où elle en est.
41. En tant que cliente, je veux que l'étape « validation » n'apparaisse atteinte qu'après la vérification de ma preuve par l'administrateur, afin que l'état affiché soit fiable.
42. En tant que cliente, je veux voir à l'étape « suivi » les informations d'expédition saisies par l'administrateur (transporteur, numéro, remarque), afin de savoir quand attendre mon colis.
43. En tant qu'administrateur, je veux la liste des commandes avec leur état et leur preuve de paiement, afin de traiter les plus anciennes d'abord.
44. En tant qu'administrateur, je veux valider ou rejeter une preuve (avec motif), afin de contrôler les paiements.
45. En tant qu'administrateur, je veux faire avancer une commande validée vers le suivi et y saisir les informations d'expédition, afin de tenir la cliente informée.
46. En tant qu'administrateur, je veux que le système refuse les passages d'état incohérents (par exemple le suivi avant la validation), afin d'éviter les erreurs de manipulation.

### Administration et sécurité
47. En tant qu'administrateur, je veux me connecter à `/admin` par e-mail et mot de passe, afin que seul mon compte accède à la gestion.
48. En tant que visiteur non connecté, je veux que toute page ou action d'administration me soit refusée, afin que les données restent protégées.
49. En tant qu'administrateur, je veux créer, modifier, publier et dépublier des produits (nom, description, prix, matières, styles, images), afin de tenir le catalogue à jour.
50. En tant qu'administrateur, je veux voir les produits de démonstration marqués « démo », afin de les remplacer par les vrais plus tard.
51. En tant que propriétaire du dépôt, je veux qu'aucun secret ne figure dans le code ou le dépôt, afin de pouvoir le laisser public.

### Couleurs et appellations commerciales
52. En tant qu'administrateur, je veux définir une couleur (teinte technique) avec une appellation commerciale par langue, afin de nommer les teintes comme la marque le souhaite.
53. En tant qu'administrateur, je veux modifier une appellation et la renvoyer en validation, afin de corriger sans publier un nom non relu.
54. En tant qu'administrateur, je veux valider une appellation avant sa publication, afin qu'aucun nom non validé n'apparaisse sur une fiche.
55. En tant que cliente, je veux ne voir que des appellations validées, afin que les noms de couleurs soient cohérents.
56. En tant qu'administrateur, je veux voir l'historique de statut d'une appellation (proposée, validée, retirée), afin de savoir qui a décidé quoi et quand.

### Service après-vente
57. En tant que cliente, je veux un moyen de contacter le service client visible depuis toutes les pages, afin d'obtenir de l'aide sans chercher.
58. En tant que cliente, je veux ouvrir une demande SAV (objet, message, référence de commande facultative) et recevoir un numéro de demande, afin de la retrouver.
59. En tant que cliente, je veux suivre l'état de ma demande (ouverte, en cours, résolue) et lire les réponses en revenant sur le site avec mon numéro de demande (et, si j'ai donné un e-mail, en recevant un message à chaque réponse), afin de ne pas relancer à l'aveugle.
60. En tant qu'administrateur, je veux voir toutes les demandes, répondre dans le fil et changer leur état, afin de traiter chaque demande jusqu'au bout.

### Multilingue, musique, blog, étude, carte
61. En tant que visiteuse, je veux utiliser le site en français ou en anglais avec un sélecteur de langue visible, afin de le lire dans ma langue.
62. En tant que visiteuse, je veux que ma langue soit retenue et que les pages produit, la commande et les messages soient traduits, afin de ne pas retomber dans l'autre langue en cours de route.
63. En tant que visiteur, je veux lancer, mettre en pause et couper une musique d'ambiance, avec un volume, afin de choisir mon ambiance.
64. En tant que visiteur, je veux que la musique ne démarre jamais toute seule et que mon choix soit retenu, afin de ne pas être dérangé.
65. En tant que lecteur, je veux lire des articles de blog sur les tee-shirts de couleur unique, classiques contre oversize, afin de choisir ma coupe.
66. En tant que cliente, je veux répondre, avant ou pendant la commande, à un formulaire d'étude de consommation (motivations, préférences, attentes), afin que la marque me connaisse mieux, et pouvoir ne pas y répondre.
67. En tant que cliente, je veux, après ma commande, une carte de félicitations adaptée à la motivation que j'ai exprimée (cadeau, plaisir personnel, événement, etc.), afin que l'achat soit personnel.
68. En tant qu'administrateur, je veux consulter les réponses à l'étude de consommation regroupées, afin d'en tirer des enseignements.

### Fonctions complémentaires (simulées ou partielles)
69. En tant que cliente, je veux enregistrer des designs en favoris, afin de les retrouver plus tard.
70. En tant que cliente, je veux voir des designs de démonstration différents à chaque chargement, afin de découvrir des idées.
71. En tant qu'évaluateur, je veux que les designs générés, la photo animée et la publication sur les réseaux sociaux portent la mention « simulé » dans l'interface, afin que je ne les prenne pas pour de vraies intégrations.
72. En tant qu'administrateur, je veux préparer une publication pour les groupes de vente des réseaux sociaux (texte et visuel d'un produit ou d'une nouveauté) et en voir l'aperçu, afin de tester le flux, sachant qu'aucun envoi réel n'a lieu.

### Qualité, accessibilité et livraison
73. En tant que personne naviguant au clavier ou avec un lecteur d'écran, je veux que formulaires, boutons et sélecteurs soient accessibles (étiquettes, focus visible, contrastes suffisants), afin d'utiliser tout le parcours.
74. En tant que personne sensible aux animations, je veux que les mouvements respectent la préférence « réduire les animations », afin de ne pas être gênée.
75. En tant qu'évaluateur TECHUNIV, je veux un lien GitHub lisible, un lien Vercel final, un README avec technologies, installation, fonctions et un tableau réalisé / simulé / restant à développer, afin de juger sans interroger l'auteur.
76. En tant qu'évaluateur, je veux une présentation de l'expérience mobile, afin de voir le parcours tel qu'il se vit sur téléphone.
77. En tant que propriétaire, je veux que `main` ne reçoive que des pull requests dont le check « CI OK » est vert, afin que la production ne parte que de code testé.

### File de tâches et fiabilité
78. En tant que cliente qui clique deux fois sur « Commander » ou dont la connexion coupe puis reprend, je veux qu'une seule commande soit créée, afin de ne pas payer ni recevoir en double.
79. En tant qu'administrateur, je veux que les commandes créées depuis plus de 7 jours, sans preuve en attente d'examen ni preuve acceptée, passent automatiquement à « annulée », afin de ne pas garder des commandes mortes dans la liste, sans annuler une commande dont la preuve attend mon examen.
80. En tant que cliente, je veux voir qu'une commande est « annulée » (et pourquoi) si elle l'est, afin de ne pas attendre une livraison qui ne viendra pas.
81. En tant qu'administrateur, je veux programmer une publication sociale (simulée) pour une date et la voir passer à « publiée (simulée) » à la première exécution du worker après l'échéance, afin de tester le flux automatisé sans réseau social réel.
82. En tant qu'administrateur, je veux voir les tâches en file (en attente, en cours, réussies, échouées, abandonnées) et relancer une tâche abandonnée, afin de diagnostiquer sans accès à la base.
83. En tant que cliente, je veux que mes coordonnées (téléphone, adresse) d'une commande annulée soient anonymisées 90 jours après son annulation, afin que le site ne conserve pas mes données sans raison.
84. En tant qu'administrateur, je veux régler dans le back-office le délai d'annulation des commandes sans preuve (7 jours par défaut) et le délai d'anonymisation après annulation (90 jours par défaut), afin d'adapter ces règles au métier sans toucher au code ni redéployer.
85. En tant qu'administrateur, je veux que la saisie d'un délai soit validée (entier de jours, bornes minimale et maximale) et que ma modification soit enregistrée dans le journal d'audit, afin d'éviter une valeur absurde et de savoir qui a changé quoi.
86. En tant qu'administrateur, je veux que le back-office ne me montre jamais une clé, un jeton ou un mot de passe en clair, et qu'il ne permette pas d'en enregistrer dans les paramètres, afin qu'une capture d'écran, une sauvegarde de base ou une fuite de journal n'expose aucun secret.
87. En tant qu'évaluateur, je veux une page de santé publique (`/api/health` ou procédure équivalente) indiquant l'état de l'application et de la base, afin de vérifier le déploiement.

### Notifications par e-mail
88. En tant que cliente ayant donné mon e-mail, je veux un message de confirmation à la réception de ma commande (numéro de commande, total, instructions de paiement, lien vers la page de suivi), afin de garder les informations pour payer, sachant que je saisis mon code de suivi, vu à l'écran et sur le reçu, sur cette page.
89. En tant que cliente, je veux un message quand ma preuve de paiement est bien reçue, puis quand elle est acceptée ou rejetée (avec le motif et le lien vers la page de suivi, où je saisis mon code pour en renvoyer une), afin de savoir quoi faire.
90. En tant que cliente, je veux un message quand ma commande est validée, puis quand elle passe en suivi (avec les informations d'expédition), et un message si elle est annulée, afin de suivre sans revenir sur le site.
91. En tant que cliente, je veux recevoir ces messages dans la langue de mon site (français ou anglais) et dans une mise en page lisible sur téléphone, afin de les comprendre et de les lire facilement.
92. En tant qu'administrateur, je veux être averti par e-mail d'une nouvelle commande, d'une preuve à examiner et d'une nouvelle demande SAV, afin de réagir sans surveiller l'écran.
93. En tant qu'administrateur, je veux voir pour chaque notification son état (en file, envoyée, échouée, non envoyée faute de domaine vérifié) et relancer un envoi échoué, afin de ne perdre aucun message.
94. En tant que cliente sans e-mail, je veux pouvoir tout suivre sur le site avec mon code de suivi, afin de ne pas être pénalisée.
95. En tant qu'évaluateur, je veux que le README et l'écran d'administration disent clairement si l'envoi d'e-mails est réel (domaine vérifié) ou limité au mode test, afin de ne pas confondre une simulation et un envoi réel.

## Implementation Decisions

### Structure du projet
- Une seule application Next.js (pas de monorepo), comme techuniv : un dépôt, un package, un déploiement Vercel, une CI. Le code est découpé en modules par domaine dans `src/` : catalogue, commandes, paiements et preuves, suivi, couleurs, SAV, contenu (blog, étude, carte), e-mails, file de tâches, paramètres, administration. Chaque module regroupe son contrat oRPC, ses dépôts Drizzle, sa logique métier et ses tests ; les composants d'interface restent rangés par niveaux d'atomic design. Un module n'importe qu'un autre module par son interface publique, jamais par ses fichiers internes.
- Un monorepo (applications et packages partagés) est écarté : il ne se justifierait que pour un second déployable, que la file Postgres avec `after()` évite, et il ajouterait de la configuration Vercel, de CI et de chemins à 15 jours de l'échéance.

### Stack et conventions (reprises de techuniv)
- Next.js 16 (App Router), TypeScript, Tailwind 4, composants shadcn sur Base UI rangés en atomic design (atomes, molécules, organismes, gabarits, pages), TanStack Query pour les appels API, Zustand pour l'état local, Context pour les composants composés, Motion avec réduction de mouvement respectée.
- API par contrat avec oRPC (contract-first). Contrats écrits d'abord, par domaine ; erreurs typées ; middlewares communs. Client et serveur sont déployés ensemble dans la même application : le type partagé issu des schémas Zod du contrat sert de contrat unique, sans générateur supplémentaire.
- Les ADR suivent le format de `docs/adr/0001-orpc-contract-first.md` de techuniv. Le premier ADR de zambia-store reprend la décision oRPC, d'autres couvrent Drizzle sur Supabase, la charte, le paiement hors site avec preuve, et la distinction réel / simulé.

### Données : Drizzle ORM sur Supabase Postgres
- Schéma TypeScript Drizzle, migrations SQL générées par drizzle-kit et versionnées dans le dépôt, appliquées sur le projet Supabase dédié que David crée lui-même.
- Connexion par postgres-js sur l'URL « Transaction pooler » de Supabase avec `prepare: false`. `DATABASE_URL` est un secret, uniquement dans les variables d'environnement Vercel.
- Les requêtes passent par des dépôts (repositories) appelés par les procédures oRPC, avec le constructeur de requêtes Drizzle, et du SQL (`sql`) lorsque l'agrégation le justifie. Aucun accès à la base depuis les composants.
- Tables principales : produits, variantes ou options (matières, styles, tailles), couleurs et leurs appellations par langue avec statut, commandes, lignes de commande, paiements et preuves, historique de statut de commande, demandes SAV et messages, réponses à l'étude, articles de blog, designs favoris, publications préparées (simulées), paramètres, tâches, livraisons d'e-mails, journal d'audit. L'e-mail de la cliente est un champ facultatif de la commande.
- Montants en entiers de FCFA (aucune décimale). Les lignes de commande enregistrent le prix unitaire et les libellés au moment de la commande (instantané) : un changement de catalogue ne modifie jamais une commande existante.
- RLS activé sans règle d'accès pour les rôles publics : seul le serveur accède aux tables.
- Le projet Supabase fournit aussi Storage (bucket privé pour les preuves de paiement et les reçus générés) et Auth (compte admin).

### Prix et personnalisation
- Un module de prix pur, partagé par le serveur et le client, calcule : prix de base du produit, supplément par matière, supplément par style, puis multiplication par la quantité et somme par lignes. Le serveur recalcule toujours le total à la commande et ignore le total envoyé par le navigateur.
- Les combinaisons autorisées (matière × style × taille × couleur) sont portées par les données du produit ; le serveur refuse une combinaison inexistante avec une erreur typée.
- Le panier vit côté client (Zustand, persisté sur l'appareil) ; seul le serveur fait foi à la validation.

### Commande, paiement, preuve, suivi
- Commande sans compte client. À la validation, une référence de suivi aléatoire non devinable (assez longue pour ne pas être énumérable) est créée ; elle donne accès à la commande, à la preuve et au suivi.
- États d'une commande : reçue, validée, en suivi, plus un état terminal « annulée ». Une commande est « reçue » dès sa création. Elle passe à « validée » uniquement par une action admin après vérification d'une preuve. Elle passe à « en suivi » par une action admin qui saisit les informations d'expédition. Elle passe à « annulée » par l'administrateur, ou automatiquement par la file de tâches lorsque la commande a plus de 7 jours sans preuve acceptée ni preuve en attente d'examen (une preuve en attente bloque l'annulation automatique) ; une commande « en suivi » ne peut plus être annulée. L'interface de suivi montre les trois étapes de l'énoncé ; « annulée » s'affiche à part. Les transitions sont une machine d'états côté serveur ; toute autre transition est refusée. Un seul module (commandes) expose l'opération de transition : une procédure d'administration ou la file ne modifie jamais directement l'état. Dans une même transaction, cette opération vérifie la transition, écrit l'état et l'historique de statut, ajoute l'entrée du journal d'audit et ajoute la tâche de notification correspondante (voir « Notifications par e-mail »). Cette connaissance n'existe donc qu'à un endroit : ajouter un état ou un message ne se fait pas en retouchant chaque procédure. La preuve de paiement et la demande SAV suivent le même principe pour leurs propres changements d'état.
- Création de commande idempotente : le navigateur envoie une clé d'idempotence générée au premier clic ; rejouer la même clé renvoie la commande déjà créée au lieu d'en créer une seconde.
- Identifiants : chaque commande a un identifiant interne, un numéro de commande lisible et non secret (affiché, utilisé par l'administration), et un code de suivi secret remis à la cliente. Seul le condensat (hash) du code de suivi est stocké, comparé en temps constant : une fuite de la base ne donne pas accès aux commandes, et l'administrateur retrouve une commande par son numéro. Même principe pour les demandes SAV (numéro de demande et secret).
- Affichage du suivi : la frise garde les trois étapes de l'énoncé ; l'état de la preuve (en attente d'examen, rejetée avec motif, acceptée) s'affiche comme un badge sous l'étape « réception ».
- La preuve de paiement a son propre état (en attente, acceptée, rejetée avec motif). Un rejet laisse la commande « reçue » et permet un nouvel envoi.
- Moyens de paiement : Wave, Orange Money, MTN MoMo, virement. Aucun débit en ligne. Les numéros et le RIB affichés viennent de variables d'environnement, avec des valeurs de démo marquées « démo » tant que David n'en a pas fourni de réelles.
- Dépôt des preuves : formats image ou PDF (SVG interdit), taille maximale 5 Mo, envoi direct vers un bucket privé par URL signée (voir « Amendements » : le corps d'une requête Vercel est plafonné à 4,5 Mo), lecture par l'administrateur via des liens signés à courte durée.
- Reçu ou récapitulatif : PDF généré côté serveur à partir de la commande (référence, lignes, total, instructions de paiement, mention « démo » le cas échéant).
- Limitation de débit sur les écritures publiques (création de commande, envoi de preuve, ouverture de demande SAV), avec un limiteur stocké dans Postgres : le module Upstash de techuniv exigerait un compte supplémentaire, non retenu.

### Administration
- Authentification par Supabase Auth (e-mail et mot de passe), un seul compte autorisé : son e-mail est dans `ADMIN_EMAIL` (variable d'environnement). Chaque procédure d'administration vérifie la session côté serveur ; les pages `/admin` redirigent vers la connexion sinon.
- Modules d'administration : catalogue, commandes et preuves, couleurs, SAV, blog, réponses à l'étude, publications sociales simulées.

### Couleurs et appellations commerciales
- Une couleur a une teinte technique (valeur hexadécimale) et, par langue, une appellation commerciale. Chaque appellation a un statut : proposée, validée, retirée, avec historique (auteur, date).
- Seules les appellations validées sont lues par les API publiques ; une couleur sans appellation validée dans la langue demandée n'est pas proposée à la sélection.

### SAV
- Une demande a un numéro, un objet, un fil de messages, un état (ouverte, en cours, résolue). Le client la retrouve avec son numéro et un secret associé (même principe que la référence de commande). Le suivi se fait sur le site ; si la cliente a donné un e-mail, chaque réponse de l'administrateur déclenche aussi une notification (voir « Notifications par e-mail »).
- Un point de contact (bouton ou lien) est présent dans l'en-tête ou le pied de toutes les pages.

### Multilingue
- Français par défaut et anglais, avec un segment de langue dans l'URL, des dictionnaires typés et un sélecteur de langue. Les contenus éditoriaux (produits, couleurs, blog) portent leurs traductions dans les données.

### Visualisation
- Rendu 2D par angles : visuels vectoriels par angle, teintés par la couleur et la forme choisies.
- Vue 3D réelle avec Three.js : modèle simplifié paramétré (couleur, style, matière), chargé à la demande, avec une alternative 2D si le navigateur ne la supporte pas ou si la connexion est lente. Le grammage (g/m²) est affiché par matière ; la 3D n'est pas présentée comme un scan.

### Charte et design system (maison-du-foot.com)
- Relevé sur la page d'accueil de maison-du-foot.com : primaire `#DAFB56` (vert-jaune), texte `#090909`, fond `#FFFFFF`, police Montserrat, boutons carrés (rayon de 0 à 3 px). La confiance de l'extraction est de 64 % : les valeurs sont vérifiées sur un rendu réel avant d'être figées. La mise en page de la fiche produit mobile (PSG collector) est analysée avant de construire la fiche.
- Ces valeurs deviennent des jetons sémantiques (`--primary`, `--foreground`, `--background`, rayon). Sur le vert-jaune, le texte est `#090909`, jamais blanc (contraste). Un test échoue si une couleur en dur apparaît dans les pages, molécules, organismes ou gabarits.
- Les blocs viennent de registres shadcn trouvés avec shoogle.dev (moteur de recherche de blocs) et installés avec la CLI shadcn après déclaration du registre dans `components.json`. Chaque bloc est rangé au bon niveau (les blocs vont dans les organismes), traduit en français, nettoyé de ses données de démo, et sa licence est vérifiée. David valide la liste des blocs avant installation.
- Composants propres au e-commerce, sans dépendance aux données (tout par propriétés) :
  - atomes : prix en FCFA, pastille de couleur, badge de statut de commande, sélecteur de quantité, mention « démo » ou « simulé » ;
  - molécules : carte produit, sélecteur de taille, sélecteur de couleur avec appellation, ligne de panier, bloc d'instructions de paiement, étape de suivi ;
  - organismes : galerie à angles, configurateur, panier, récapitulatif de commande, frise de suivi, formulaire de preuve, formulaire SAV ;
  - gabarits : boutique publique, administration.
- Documentation du design system : création de `docs/design-system.md` (tableau des niveaux, règles, état) sur le modèle de techuniv, et page `/design-system`.

### Contenu et fonctions de priorité 2
- Musique : lecteur réel (lecture, pause, coupure, volume), coupé par défaut, préférence retenue ; morceaux libres de droits CC0 avec auteur et licence dans le README, validés à l'écoute par David.
- Blog : articles en base (au moins deux : tee-shirts unis, classique contre oversize), en français et en anglais.
- Étude de consommation : formulaire à choix (motivations, préférences, attentes) lié à la commande, facultatif, résultats consultables par l'administrateur.
- Carte de félicitations : gabarits par motivation exprimée, affichée après la commande et téléchargeable en image.

### Fonctions de priorité 3 (simulées, documentées comme telles)
- Publication sur les réseaux sociaux : l'administrateur prépare un message et un visuel et en voit l'aperçu ; l'état « simulé » est enregistré. Aucun appel à une API de réseau social (aucun jeton).
- Photo vers vidéo animée et brandée : démonstration visuelle sans génération par IA, marquée « simulé ».
- Designs Print on Demand : motifs générés de façon procédurale à chaque chargement, selon les goûts déclarés dans l'étude, marqués « simulé ». Les favoris sont réels : enregistrés dans l'appareil ou la base.

### Notifications par e-mail
- **Service** : Resend (compte créé par David), appelé depuis un adaptateur derrière une interface d'envoi, afin de pouvoir changer de service et de tester sans réseau. La clé d'API `RESEND_API_KEY` est un secret : variable d'environnement Vercel uniquement, jamais dans le dépôt ni dans la table des paramètres. `EMAIL_FROM` et `EMAIL_MODE` sont des variables non secrètes.
- **Modèles** : écrits en React Email dans le dépôt (versionnés, relus en PR et testables), en français et en anglais, avec la charte du site, une seule colonne lisible sur mobile et une version texte. Les modèles hébergés de Resend ne sont pas utilisés : ils dépendent du compte et ne se relisent pas en PR. (La demande « resend.email » est comprise comme React Email, la bibliothèque de modèles de l'équipe Resend ; à corriger si autre chose était visé.)
- **Événements notifiés à la cliente** (si un e-mail a été donné, champ facultatif et validé) : commande reçue, preuve reçue, preuve acceptée, preuve rejetée (motif et lien de renvoi), commande validée, commande en suivi (informations d'expédition), commande annulée, réponse du SAV. **À l'administrateur** (adresse `ADMIN_EMAIL`) : nouvelle commande, preuve à examiner, nouvelle demande SAV.
- **Envoi par la file** : chaque notification est une tâche de type `send_email`, ajoutée dans la même transaction que le changement d'état qui la provoque (pas de message pour un état annulé par une erreur, pas d'état sans message), avec une clé d'idempotence composée de l'événement et de l'objet concerné (un même événement n'envoie jamais deux messages). La charge utile ne contient que des identifiants : le worker relit la commande, l'adresse et la langue au moment de l'envoi, et applique la règle « aucune donnée personnelle dans les tâches ». Les erreurs temporaires sont retentées avec attente, les erreurs permanentes (adresse refusée) passent directement à « abandonnée ».
- **Suivi des envois** : une table de livraisons enregistre l'événement, l'objet, l'état (en file, envoyée, échouée, non envoyée faute de domaine vérifié), l'identifiant renvoyé par Resend et l'erreur nettoyée ; ni le contenu ni l'adresse complète ne sont stockés (adresse masquée). Un écran d'administration les liste et permet de relancer un envoi échoué.
- **Mode test et domaine** : sans domaine vérifié chez Resend, l'envoi n'est possible que vers l'adresse du compte (confirmé dans la documentation Resend). `EMAIL_MODE=sandbox` envoie donc seulement les notifications à l'administrateur, à condition que `ADMIN_EMAIL` soit l'adresse du compte Resend (sinon Resend refuse l'envoi et la livraison passe en « échouée », visible dans l'administration) ; celles destinées aux clientes sont enregistrées « non envoyées faute de domaine vérifié », jamais redirigées vers une autre adresse. `EMAIL_MODE=live` s'active quand David a vérifié un domaine et renseigné `EMAIL_FROM`. Le mode actif est affiché dans l'administration et dans le README.
- **Le code de suivi n'est jamais dans un e-mail** : il n'est stocké que haché, donc la tâche d'envoi ne peut pas le relire, et il ne doit transiter ni par la file ni par la messagerie. Les messages contiennent le numéro de commande (non secret) et un lien vers la page de suivi, où la cliente saisit le code vu à l'écran et sur le reçu PDF. Conséquence assumée : une cliente qui a perdu son code ne le retrouve pas dans sa boîte mail ; le reçu PDF et l'écran de confirmation le lui rappellent et l'invitent à le noter.
- **Messages transactionnels uniquement** : aucune prospection, aucun traceur d'ouverture ; l'adresse sert aux seules notifications de la commande ou de la demande, et elle est effacée avec les coordonnées lors de l'anonymisation.
- **Délai** : l'envoi part juste après le changement d'état (via `after()`) ; le cron quotidien rattrape les envois en retard, et le bouton « Traiter maintenant » les force.

### File de tâches (queue)
- **Pourquoi** : certaines opérations doivent se faire en différé, ou à une échéance, avec reprise sur échec : expiration des commandes sans preuve, anonymisation après 90 jours, publications sociales programmées (simulées), et envoi des notifications par e-mail avec reprise sur échec. La génération du PDF de reçu reste synchrone, car la cliente le télécharge immédiatement.
- **Choix** : file stockée dans Postgres (table `jobs` gérée par Drizzle), sans service ni compte supplémentaire. Un service externe (par exemple QStash d'Upstash) est écarté pour l'instant car il exige un compte ; il reste la voie d'évolution documentée dans l'ADR.
- **Modèle d'une tâche** : type, charge utile validée par un schéma Zod propre au type, état (en attente, en cours, réussie, échouée, abandonnée), nombre de tentatives et maximum, échéance d'exécution, verrou avec date, dernière erreur, clé d'idempotence unique (une même tâche n'est pas ajoutée deux fois).
- **Interface du module** : le module de file expose peu d'opérations : ajouter une tâche (dans une transaction fournie par l'appelant), exécuter les tâches échues (`runDueJobs`, avec une horloge et une limite de durée), relancer une tâche abandonnée. La route protégée, `after()`, le cron et le bouton d'administration appellent tous la même opération d'exécution ; aucun ne contient de logique de file. L'horloge est un paramètre (interface avec adaptateur système et adaptateur figé dans les tests) : les délais de 7 et 90 jours, l'attente exponentielle et le verrou périmé se testent sans attendre.
- **Exécution** : un worker réserve les tâches échues avec `FOR UPDATE SKIP LOCKED` pour que deux exécutions ne prennent jamais la même tâche ; en cas d'échec, nouvelle tentative avec attente exponentielle jusqu'au maximum, puis état « abandonnée » ; un verrou plus ancien que sa durée de validité est récupéré (reprise après plantage). Les gestionnaires doivent être idempotents.
- **Déclenchement** : sur Vercel Hobby, un cron ne peut tourner qu'une fois par jour (vérifié dans la documentation Vercel) ; la file ne dépend donc pas d'un cron fréquent. Le worker est une route protégée par un secret (`CRON_SECRET`) appelée (1) juste après l'ajout d'une tâche, via `after()` de Next.js pour traiter en quasi-immédiat, (2) par un cron quotidien de rattrapage (expirations, anonymisation, tâches en retard), (3) par un bouton « Traiter maintenant » de l'administration. Les publications programmées sont donc exécutées à la première occasion après leur échéance, et non à la minute ; le README le précise.
- **Paramètres de l'administration** : une table de paramètres clé-valeur typée (Drizzle) porte `délai d'annulation` (jours, défaut 7, bornes 1 à 90) et `délai d'anonymisation` (jours, défaut 90, bornes 30 à 365). Un écran « Paramètres » du back-office les affiche et les modifie ; chaque modification est validée par Zod côté serveur, réservée à l'administrateur et enregistrée au journal d'audit. Les valeurs par défaut sont créées par le script de graines. Un changement s'applique aux exécutions suivantes du worker : il ne rétroagit pas sur les commandes déjà annulées ni déjà anonymisées.
- **Aucune donnée sensible en clair dans les paramètres** : la table n'accepte que des clés déclarées dans un registre typé du code (liste fermée, chacune avec son schéma Zod, son type de valeur et sa classe « publique » ou « interne ») ; une clé inconnue est refusée, il n'existe pas de paramètre libre. Les secrets (clés Supabase, `DATABASE_URL`, `CRON_SECRET`, jetons d'API de réseaux sociaux) ne sont jamais des paramètres : ils vivent uniquement dans les variables d'environnement de Vercel. Une valeur qui ressemble à un secret (jeton, longue chaîne aléatoire, mot de passe) est refusée à l'enregistrement. Les API publiques ne renvoient que les paramètres de classe « publique » ; l'écran « Paramètres » n'affiche que les clés déclarées, et tout futur paramètre sensible serait masqué à l'affichage et chiffré avant stockage (aucun n'existe dans cette version). Les numéros de paiement et le RIB restent dans les variables d'environnement, hors de cette table.
- **Même règle pour les autres tables techniques** : la charge utile d'une tâche ne contient que des identifiants (jamais de nom, téléphone, adresse, lien signé ou secret), la dernière erreur d'une tâche est nettoyée avant stockage, et le journal d'audit n'enregistre ni secret ni coordonnées de clients, seulement l'action, l'auteur, la date et les valeurs des paramètres publics modifiés.
- **Administration** : écran des tâches (liste filtrable, dernière erreur, relance d'une tâche abandonnée), accessible à l'administrateur seulement.
- **Types de tâches initiaux** : envoi d'une notification par e-mail, expiration d'une commande (7 jours après sa création), anonymisation d'une commande annulée (90 jours après son annulation), publication sociale simulée. Les deux délais sont des paramètres métier modifiables dans le back-office (voir « Paramètres de l'administration »), lus par le worker à chaque exécution et non figés au déploiement.

### Améliorations nécessaires intégrées
- **État de départ du dépôt** : `.env.example` contient aujourd'hui `ADMIN_PASSWORD=change-me`, incompatible avec Supabase Auth : il est remplacé par la liste complète des variables sans valeur (`DATABASE_URL`, clés Supabase, `ADMIN_EMAIL`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_MODE`, variables d'affichage du paiement). `next.config.ts` active `cacheComponents` et `partialPrefetching` : le premier bloc de travail vérifie, dans la documentation Next.js livrée dans `node_modules/next/dist/docs/`, la compatibilité avec `after()`, les routes dynamiques et la langue dans l'URL, et consigne dans un ADR tout désactivage de ces options. Dépendances, CI, `docs/adr/` et `docs/design-system.md` n'existent pas encore dans ce dépôt : la base qualité les crée en reprenant ceux de techuniv.
- **Validation de l'environnement** : un schéma Zod valide les variables d'environnement au démarrage et échoue clairement s'il en manque ; `.env.example` les liste toutes, sans valeur.
- **Jeu de démonstration** : un script de graines idempotent crée les produits de démo, couleurs validées, articles de blog et morceaux déclarés ; les migrations sont appliquées par une commande explicite, non pendant le build Vercel, et documentée dans le README (`db:migrate`, puis `db:seed`). David la lance lui-même une première fois depuis son poste avec l'URL de la base du projet Supabase dédié, qui reste dans son environnement local et n'est jamais commitée ; la CI n'a pas accès à la base de production.
- **Journal d'audit** : les actions d'administration sensibles (validation ou rejet de preuve, changement d'état, validation de couleur, relance de tâche) sont enregistrées avec la date et l'auteur.
- **Disponibilité** : pas de gestion de stock (articles à la demande) ; un produit est actif ou non. Le README le dit.
- **Données personnelles** : seules les données nécessaires sont collectées (nom, téléphone, adresse, e-mail facultatif) ; l'étude de consommation est facultative et annonce son usage ; aucun traceur d'analyse n'est ajouté ; la rétention et l'anonymisation sont décrites dans le README.
- **Référencement et partage** : métadonnées par page, balises de langue alternatives, plan du site et aperçu de partage pour les fiches produit.
- **Observabilité** : page de santé (application et base), erreurs journalisées côté serveur sans données personnelles.
- **Parcours de bout en bout** : un test navigateur (Playwright) de fumée du parcours commande, exécuté localement avant livraison et non obligatoire en CI, en raison de son coût. « Testé » pour la production désigne donc les étapes de la CI (lint, types, tests unitaires et d'intégration, build) et ce contrôle manuel.

### Transverse
- Performance : images optimisées par Next.js, chargement différé de la 3D et du lecteur, objectif Lighthouse d'au moins 90 en performance et en accessibilité sur mobile pour l'accueil et la fiche produit.
- Accessibilité : cible WCAG 2.2 AA (contrastes, clavier, étiquettes, mouvements réduits).
- Sécurité : validation Zod de toutes les entrées, contrôle de session admin côté serveur, limitation de débit, fichiers privés, aucun secret dans le dépôt (seul `.env.example` sans valeur).
- Livraison : Vercel avec prévisualisation par PR et production à la fusion sur `main`. Le pipeline GitHub Actions reprend celui de techuniv : qualité (lint et types), tests unitaires et d'intégration en parallèle, build, puis verrou « CI OK ». La règle de `main` est dans `docs/ruleset-main.json` ; David l'importe lui-même.
- README (troisième personne) : technologies, installation et exécution, fonctions, intégrations externes, tableau réalisé / simulé / à développer. Les croquis du client n'ont pas été fournis : le parcours est déduit de l'énoncé et de la page mobile de référence, et le README le dit.

## Testing Decisions

- **Un bon test** vérifie un comportement observable (réponse d'une procédure, contenu affiché, état de commande, fichier produit), jamais un détail d'implémentation (appels internes, structure de dossiers, noms de fonctions privées).
- **Seam 1, API (principal)** : le routeur oRPC appelé en mémoire, sur une base PGlite à laquelle sont appliquées les mêmes migrations Drizzle que celles de production. Il couvre : création de commande et recalcul du prix total (y compris tentative de prix falsifié et de combinaison invalide), dépôt de preuve (formats, taille, type réel), transitions d'état (cas valides et refusées), rejet de preuve et renvoi, validation des appellations de couleur et leur invisibilité tant que non validées, SAV (création, fil, accès par numéro), garde admin (appel sans session refusé, avec une session d'un autre e-mail refusé), limitation de débit, favoris. Le stockage de fichiers et l'authentification sont des interfaces (ports) avec des adaptateurs en mémoire dans les tests.
- **Seam 2, écrans clés** : les organismes configurateur et panier, rendus avec Testing Library et un client oRPC simulé, vérifient les quantités dynamiques, le total affiché, l'avertissement de combinaison invalide, la persistance du panier, le sélecteur de langue et le lecteur de musique (coupé par défaut).
- **Notifications par e-mail** : seam 1, avec une interface d'envoi simulée en mémoire : chaque changement d'état (commande reçue, preuve reçue, acceptée, rejetée, validée, en suivi, annulée, réponse SAV) crée exactement une tâche, dans la même transaction ; aucun message sans adresse ; le même événement rejoué n'en crée pas deux ; le message est dans la langue de la commande ; en `sandbox`, seuls les messages à l'administrateur partent et les autres sont enregistrés « non envoyés » ; l'erreur temporaire est retentée, l'erreur permanente est abandonnée ; l'adresse n'apparaît ni dans la charge utile, ni dans les journaux, ni dans la table de livraisons ; l'anonymisation efface l'adresse. Les modèles React Email sont rendus en test et vérifiés sur leur contenu (numéro, total, lien, texte FR et EN). Un envoi réel vers un compte de test Resend se fait à la main, avant livraison.
- **Non-exposition des données sensibles** : seam 1 : une clé inconnue est refusée ; une valeur ressemblant à un secret est refusée ; l'API publique ne renvoie aucun paramètre interne ; la charge utile d'une tâche créée à partir d'une commande ne contient aucun champ personnel ; le journal d'audit d'une modification de paramètre ne contient ni secret ni coordonnée ; la dernière erreur d'une tâche échouée est nettoyée. Seam 2 : l'écran « Paramètres » n'affiche que les clés déclarées.
- **Paramètres** : seam 1 : lecture des valeurs par défaut, modification valide, refus hors bornes ou non entier, refus sans session admin, entrée au journal d'audit, et prise en compte d'un nouveau délai à l'exécution suivante du worker (une commande de 5 jours est annulée après passage du délai à 4 jours, pas avant). Seam 2 : l'écran « Paramètres » affiche l'erreur de validation.
- **File de tâches** : testée par le seam 1 (enregistrement d'une tâche, exécution du worker en mémoire sur PGlite) : expiration d'une commande sans preuve à l'échéance et refus d'expirer une commande « en suivi », reprise d'une tâche échouée avec attente puis état « abandonnée », récupération d'un verrou périmé, unicité par clé d'idempotence, refus du worker sans secret, publication simulée à l'échéance. PGlite n'a qu'une connexion : la réservation concurrente (`SKIP LOCKED` sous charge) n'est pas démontrée par ces tests, et le README le signale.
- **Couverture complémentaire par les seams** : cycle de vie d'une appellation de couleur (proposée, modifiée puis renvoyée en validation, validée, retirée, historique), étude de consommation (facultative, enregistrement, agrégat admin), blog (lecture par langue), page de santé, écran des tâches (refusé sans session admin) : seam 1. Carte de félicitations adaptée à la motivation, repli 2D de la vue 3D, mention « démo » et « simulé » visible, répartition d'une commande sur plusieurs tailles et couleurs, choix entre poursuivre et commander : seam 2.
- **Accessibilité** : une vérification automatisée (axe, via Testing Library) sur les organismes clés du seam 2 ; le contrôle clavier et lecteur d'écran reste manuel.
- **Présentation de l'expérience mobile** : un script Playwright produit des captures à 390 px des étapes du parcours, rangées dans le dépôt et référencées dans le README ; le script n'est pas exécuté en CI.
- **Images** : `next/image` avec dimensions obligatoires pour éviter les sauts de mise en page ; contrôle par Lighthouse en manuel.
- **Idempotence et secrets** : rejouer une clé d'idempotence ne crée pas de seconde commande ; une référence erronée ou proche d'une vraie est refusée de la même façon qu'une référence inconnue.
- **Vérifications hors seams** : le test de jetons de design (aucune couleur en dur) ; la génération du PDF de reçu vérifiée sur son contenu ; un contrôle visuel manuel du rendu réel dans un navigateur à 390 px et à 1280 px avant de déclarer une fonction terminée, avec les échecs rapportés tels quels.
- **Contrat** : les schémas Zod du contrat oRPC sont l'unique contrat entre client et serveur. Les tests incluent des cas d'erreur typée, de champ absent ou nul, et de valeur hors limites.
- **Prior art**, dans le dépôt public davexstudio-dev/techuniv : `tests/integration/api.test.ts` (appel du routeur), `tests/unit/design-tokens.test.ts`, `tests/unit/showcase.test.tsx` et `tests/integration/home.test.tsx` (rendu de composants). `tests/unit/rate-limit.test.ts` vise Upstash, écarté ici : seul son style sert de modèle pour le limiteur Postgres, dont les tests sont à écrire.
- **Intégration continue** : aucun secret ni base distante exigés ; PGlite suffit.

## Out of Scope

- Relance des paniers abandonnés et cohérence avec une application mobile (retirées de l'énoncé du 25 décembre).
- Paiement en ligne automatique (agrégateur, API Wave, Orange ou MTN) : le paiement reste hors du site avec preuve.
- Comptes clients, historique multi-commandes, mots de passe clients.
- Envoi de SMS ou de messages WhatsApp.
- E-mails de prospection (nouveautés, promotions) et de relance commerciale : reportés. Ils exigeraient un consentement explicite, un lien de désinscription, une liste d'abonnés et un domaine vérifié, qui n'existe pas encore ; reprise possible quand le domaine sera vérifié chez Resend.
- Réception et traitement des rebonds, livraisons et plaintes par webhook Resend : reportés. Sans domaine vérifié, aucun e-mail client ne part, donc aucun retour ne peut arriver ; le statut reste « accepté par Resend ». Reprise avec le domaine : route publique à signature vérifiée, secret de webhook dans Vercel, états livré, rebondi et plainte, arrêt des envois vers une adresse en rebond.
- Suivi d'ouverture des e-mails : non construit, pour ne pas pister les clientes ; il dépendrait de toute façon des événements du webhook ci-dessus et ne servirait qu'à la prospection.
- Publication réelle sur les réseaux sociaux, génération vidéo par IA, génération réelle de designs par IA.
- Nom de domaine personnalisé, passerelle de livraison réelle, calcul de frais de port par transporteur.
- Les croquis du client, non fournis : rien n'est inventé à leur place.
- Langues autres que le français et l'anglais.
- Service de file externe (QStash, Redis) et exécution à la minute : voie d'évolution documentée, non construite.
- Analyse antivirus des fichiers de preuve de paiement (seuls le type et la taille sont contrôlés).
- Gestion de stock et réservation d'articles.

## Further Notes

- **Échéance** : samedi 9 janvier 2027 à 10 h (Abidjan). Le plan avance par priorité (1, puis 2, puis 3) ; une branche et une PR par bloc cohérent, et chaque PR n'est ouverte qu'à la demande de David, qui fusionne lui-même. Rien n'est poussé sur `main`.
- **Actions réservées à David** : créer le projet Supabase « zambia-store », ajouter les variables d'environnement dans Vercel, importer le dépôt dans Vercel, importer le ruleset de `main`, ajouter TECHUNIV comme reviewer ou collaborateur, fournir l'e-mail admin (jamais le mot de passe) et créer lui-même ce compte dans Supabase Auth avec le mot de passe de son choix, lancer une fois les commandes de migration et de graines, créer le compte Resend, y créer la clé d'API et la mettre dans Vercel, vérifier un nom de domaine chez Resend (sans domaine, les e-mails aux clientes restent « non envoyés » : mode test seulement), choisir l'adresse d'expédition `EMAIL_FROM`, valider les blocs shoogle et les morceaux de musique.
- **Ordre de coupe si le temps manque** (décidé par David) : 1) fonctions simulées de priorité 3, 2) e-mails aux clientes (ceux de l'administrateur restent), 3) écran des paramètres (les deux délais deviennent des constantes documentées). La commande, le paiement avec preuve, le suivi, les couleurs et le SAV ne sont jamais coupés. Tout ce qui est coupé figure « à développer » dans le README, jamais présenté comme fait.
- **Honnêteté réel / simulé** : le tableau du README est maintenu à chaque PR et fait foi.
- **Glossaire** : `GLOSSARY.md` fait foi (numéro de commande, code de suivi, preuve de paiement, appellation commerciale, étape de suivi, demande SAV).
- **Paramètres modifiables** : seuls ces deux délais le sont dans cette version. Les autres valeurs métier (prix, appellations) se gèrent dans leurs écrans ; les numéros de paiement et tous les secrets restent dans les variables d'environnement.
- **Notifications** : tant qu'aucun domaine n'est vérifié chez Resend, les notifications aux clientes ne partent pas (mode test) ; c'est une limite du service, déclarée dans le README et l'administration, pas un défaut caché.
- **Limite connue de la file** : sur Vercel Hobby, le cron est quotidien ; l'exécution quasi immédiate repose sur `after()` et sur le bouton d'administration. Une exécution garantie à la minute exigerait un plan payant ou un service externe, décision de David.
- **Référence mobile** : la fiche « maillot PSG collector édition champions 2025 » de maison-du-foot.com sert d'inspiration de mise en page ; elle n'a pas encore été analysée en détail.

## Amendements (revue du 25 décembre 2026)

Cette section **prévaut** sur le texte ci-dessus en cas de contradiction. Cette issue devient l'**issue parente de référence** : elle n'est plus `ready-for-agent` ; le travail est découpé en onze tickets enfants ordonnés (voir « Découpage »). Le dépôt a désormais `main` avec le socle Next.js et la CI `CI OK` (fusion de `claude/base-projet` faite) ; `GLOSSARY.md`, `DESIGN.md`, `check:contrast` et `@shadcn/lint` sont sur la branche `chore/revue-specs`, à fusionner avant le ticket #3.

### Vocabulaire (GLOSSARY.md)

« Référence de suivi » est banni. Le **numéro de commande** (`ZB-2026-0001`) est public, non secret, affiché partout et donné en motif de paiement. Le **code de suivi** est secret, stocké haché, jamais envoyé par e-mail ; avec le numéro de commande il ouvre le suivi et le dépôt de preuve. Même couple pour le SAV : **numéro de demande SAV** (`SAV-…`) et **code de suivi SAV**.

### Perte du code de suivi : trois filets de sécurité

Scénario réel : la cliente valide, passe sur Wave ou Orange Money, et le navigateur décharge l'onglet. Sans code, elle a payé mais ne peut plus envoyer sa preuve.

- **Coffre local de l'appareil** : le navigateur mémorise (`localStorage`, store Zustand persisté) le numéro de commande, le code de suivi et la date des commandes passées sur cet appareil. La page de suivi et un accès « Mes commandes » la reconnectent d'un geste ; un bouton « Effacer de cet appareil » (téléphone partagé) vide le coffre. Le serveur continue de ne stocker que le condensat.
- **Écran de confirmation** : encart à fort contraste avec le code, bouton « Copier le code » (un tap), bouton principal « Télécharger le reçu PDF (avec code et instructions) », lien de suivi pré-rempli (`?order=ZB-…`) pour l'e-mail, de sorte qu'il ne reste que le code à coller.
- **Régénération par l'administrateur** : opération protégée « Régénérer un code de suivi » sur l'écran d'une commande, journalisée dans le journal d'audit, qui affiche le nouveau code **une seule fois** à l'administrateur pour qu'il le transmette à la cliente après vérification de son identité par le SAV. L'ancien code cesse de fonctionner.

### Preuve de paiement : plafond de requête Vercel

Vercel refuse (`413`) tout corps de requête supérieur à 4,5 Mo (environ 3,3 Mo d'un fichier encodé en Base64 dans du JSON) : une preuve de 5 Mo ne peut donc pas passer par `/rpc`.

- **Décision** : envoi **direct vers Supabase Storage par URL signée à usage unique**. La procédure oRPC vérifie le couple (numéro de commande, code de suivi) et la limite de débit, crée l'URL (`createSignedUploadUrl`) dans le bucket privé ; le navigateur envoie le fichier à Supabase ; il appelle ensuite `confirmProofUpload`, qui lit l'objet, contrôle les octets d'en-tête (`%PDF-`, PNG, JPEG, WEBP ; **SVG interdit**) et la taille réelle (5 Mo), puis enregistre la preuve ou supprime l'objet invalide.
- **Repli** si l'URL signée ne tient pas dans le temps : plafond annoncé dans l'interface (US #36) ramené à **4 Mo**, fichier envoyé en binaire (`File` / `FormData`), jamais en Base64.

### Bibliothèques serverless et exécution en processus

- Reçu PDF synchrone (US #34) : **`pdf-lib`** avec police embarquée (pas de navigateur sans tête, pas de `canvas` natif), testable sous Vitest.
- Carte de félicitations téléchargeable (US #67) : **`next/og` (`ImageResponse`)**, fourni par Next.js, en PNG aux couleurs de la marque.
- **Three.js** (US #12-13) : la fiche produit s'affiche **toujours en 2D vectorielle multi-angles** au chargement ; 0 octet de Three.js dans le bundle initial de la route. Le module se charge par `next/dynamic` (`ssr: false`) **seulement au clic** sur « Activer la vue 3D », après détection de WebGL et de `navigator.connection?.saveData` (repli 2D). Ceci protège l'objectif Lighthouse mobile ≥ 90.
- **File de tâches** : `after()` appelle **directement en processus** `runDueJobs()` ; il ne fait **pas** de `fetch` vers la route HTTP (bloqué par la protection de déploiement des aperçus Vercel). La route protégée par `CRON_SECRET` ne sert qu'au cron quotidien ; le bouton « Traiter maintenant » appelle la même fonction.
- **Next.js 16 et `cacheComponents: true`** : la locale (`/fr`, `/en`) et la garde `/admin` passent par `src/proxy.ts` (et non `middleware.ts`) ; les sous-arbres dynamiques sont enveloppés dans `<Suspense>`. Le premier ticket vérifie cela dans `node_modules/next/dist/docs/`.
- **Modules** : chaque module métier a deux points d'entrée : `domain.ts` (pur, sans I/O, importable côté client : types, statuts, schémas Zod, calcul du prix FCFA) et `server.ts` (`import "server-only"` : procédures, dépôts Drizzle, transitions transactionnelles). Le schéma Drizzle est réexporté dans `src/db/schema.ts`. Un `index.ts` qui mélangerait les deux casserait le bundle client (postgres-js).

### Configurateur à deux vitesses (US #20)

- **Mode standard** (par défaut) : une couleur, une taille, matière, style, quantité ; barre sticky basse (« Prix total FCFA » et « Ajouter au panier ») ; après l'ajout, enchaîner une autre taille en un tap.
- **Mode « Commande groupée »** : bouton qui ouvre un tiroir bas (`Sheet`) pour ajouter plusieurs lignes (couleur validée, taille, quantité) à la matière et au style choisis, avec total cumulé en direct et ajout groupé au panier en un clic. Aucune matrice couleurs × 7 tailles affichée par défaut à 360 px.

### Mobile et étude de consommation

- **Zone basse mobile** : réservée à la barre sticky d'achat ; aucune bulle flottante. L'en-tête compact porte le logo, l'icône du lecteur de musique (muet par défaut, popover volume et piste, monté dans le layout racine pour ne pas couper à la navigation), le sélecteur FR | EN et le panier avec compteur. SAV et suivi de commande : en-tête, menu mobile et pied de page.
- **Instructions de paiement** : un bouton « Copier » (retour « Copié ! ») à côté du numéro Wave, Orange Money, MTN MoMo ou IBAN, du montant exact et du numéro de commande à indiquer ; `tabular-nums` sur tous les montants et numéros.
- **Étude de consommation** (US #66-67) **non bloquante** : jamais de questionnaire au milieu de l'adresse. Une seule question optionnelle (« Pour quelle occasion ? » cadeau, plaisir personnel, événement, groupe) à la validation ou sur l'écran de confirmation, qui génère aussitôt la carte de félicitations ; un tiroir facultatif de trois questions courtes pour l'étude complète. Elle ne retarde jamais l'accès aux instructions de paiement.

### Design (DESIGN.md)

- `--primary` (`#DAFB56`) est **réservé aux surfaces pleines** avec texte `#090909` (16,99:1). Sur blanc il ne fait que 1,17:1 : liens, bordures, cases et étapes actives utilisent `--accent-ink` (`#090909`). Thème clair unique ; `npm run check:contrast` mesure les couples.
- Deux badges distincts : **`DÉMO`** (fonction réelle, données fictives : produits, numéros de paiement, RIB) et **`SIMULÉ`** (fonction non connectée : publication sociale, photo vers vidéo, designs procéduraux), ce dernier précédé d'une phrase d'explication au-dessus de la section.
- Montserrat est auto-hébergée (`latin`, `latin-ext`) ; le corps de texte mobile fait 16 px au minimum. La fiche produit mobile de référence (PSG collector) est relevée et consignée dans `DESIGN.md` avant de construire la fiche.

### Découpage (tickets enfants)

Ordre de coupe de David : 1) priorité 3, 2) e-mails aux clientes, 3) écran des paramètres. Les tickets enfants (liés à cette issue comme sous-tickets, avec dépendances natives) sont listés ci-dessous.

- [ ] #3 Fondations
- [ ] #4 Authentification /admin et gabarits (après #3)
- [ ] #5 Couleurs et appellations (après #4)
- [ ] #6 Catalogue, fiche, configurateur, prix (après #5)
- [ ] #7 Vue 3D à la demande (après #6)
- [ ] #8 Panier, commande, reçu PDF (après #6)
- [ ] #9 Preuve, suivi, validation admin (après #8)
- [ ] #10 SAV (après #4)
- [ ] #11 File de tâches et paramètres (après #9)
- [ ] #12 E-mails (après #9, #10, #11) : coupable en 2e
- [ ] #13 Priorités 2 et 3, livrables (après #6, #8, #11) : priorité 3 coupable en 1er

---

## Mise à jour du 26 décembre 2026 : état réel du dépôt

Cette section **prévaut** sur tout le texte ci-dessus en cas de contradiction, comme les amendements précédents. Elle décrit ce qui existe sur `main` (dernier commit : fusion de la PR #17) et ce qui reste à faire. Échéance inchangée : samedi 9 janvier 2027, 10 h (Abidjan).

### Outils : ce qui a changé depuis la spec

| La spec dit | État réel |
|---|---|
| npm, `npm run <script>` | **pnpm** 10.28 (`pnpm <script>`), `packageManager` épinglé, `pnpm-workspace.yaml` (surcharge `@next/env` pour varlock) |
| ESLint, `@shadcn/lint` | **Biome** 2.6 (`pnpm lint`, `pnpm lint:fix`) ; ESLint et `@shadcn/lint` retirés. « Règle ESLint » se lit « règle Biome ou test » |
| `.env.example` sans valeur ; schéma Zod des variables au démarrage | **varlock** : `.env.schema` versionné, `env.d.ts` générée, `pnpm env:check`. `.env.example` supprimé. **zod** valide les données et les entrées |
| Aucun code Supabase | `@supabase/supabase-js` et `@supabase/ssr` installés ; clients navigateur et serveur dans `src/lib/supabase` (variables validées par zod) |

### Fait

- **Socle** : Next.js 16.5 avec `cacheComponents` et `partialPrefetching` actifs (le build passe), CI GitHub Actions complète (qualité, build, E2E Chromium, sécurité et CodeQL, verrou « CI OK ») avec une valeur factice pour `ADMIN_PASSWORD`. PR #2, #14, #16.
- **Design system** (PR #17) : shadcn, preset `bQrg5vGkK` (Base UI, Lyra, Hugeicons, Montserrat), composants dans `src/components/atoms`, jetons de `DESIGN.md` (thème clair unique, `--primary` réservé aux surfaces pleines, `--accent-ink`), `pnpm check:contrast` (13 couples), page `/design-system` (noindex), `docs/design-system.md`, atome `TransparencyBadge` (DÉMO). Registres déclarés dans `components.json` : `@shadcnblocks`, `@react-bits`, `@reui`, `@shadcndesign`, `@beste-ui`, `@shadcnstore`, `@arc`, `@efferd`.
- **Administration (maquette)** : `/admin` affiche un tableau de bord de démonstration (blocs `@efferd` `app-shell-3` et `dashboard-4`, en français, en FCFA, badge DÉMO). **Aucune authentification.**
- **Déploiement** : Vercel (aperçu par PR, production à la fusion). Variables en place : `ADMIN_PASSWORD`, `_VARLOCK_ENV_KEY` (exigée par varlock sur Vercel), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Le projet Supabase dédié existe.

### Pas encore fait

- Drizzle (schéma, migrations, `db:migrate`, `db:seed`), oRPC (contrats, `base.ts`, limiteur), TanStack Query, Zustand.
- Tests : Vitest, PGlite, Testing Library (le dossier `tests` n'existe pas ; la CI n'a pas de job de tests) ; test des couleurs en dur.
- `docs/adr/` (aucun ADR), `docs/ruleset-main.json`.
- `src/proxy.ts`, routage `[locale]`, `/api/health`, convention `domain.ts` / `server.ts`.
- Authentification de `/admin` (Supabase Auth), journal d'audit, `PublicTemplate`.
- Tout le métier : couleurs, catalogue, configurateur, panier, commande, preuve, suivi, SAV, file de tâches, e-mails, contenus.
- `README.md` : décrit encore la boutique et l'administration comme des squelettes ; le tableau réalisé / simulé / à développer reste à créer.
- Variables à ajouter à `.env.schema` : `DATABASE_URL`, `ADMIN_EMAIL`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_MODE`, variables d'affichage du paiement.

### Découpage : état

- [ ] #3 Fondations : **partiel**. Faits : shadcn et jetons, Montserrat, `pnpm check:contrast`, `typecheck`, CI de base, variables validées par varlock. Reste : le reste de la liste ci-dessus.
- [ ] #4 à #13 : non commencés.
- #15 (dépendances Supabase) : livré par la PR #16 ; reste ouvert à fermer.

### Points à trancher (David)

1. **`ADMIN_PASSWORD` est obligatoire dans `.env.schema`** (décision de la migration varlock), alors que la spec veut Supabase Auth avec `ADMIN_EMAIL` et aucun mot de passe dans l'application. À l'étape #4 : remplacer `ADMIN_PASSWORD` par `ADMIN_EMAIL` (et retirer la valeur factice de la CI), ou conserver un mot de passe unique comme techuniv.
2. **`/admin` est public** : il n'affiche que des chiffres fictifs, mais doit être protégé avant toute donnée réelle (#4).
3. **Blocs de registres** : les blocs e-commerce de `@shadcnblocks` essayés sont écrits pour Radix et ne compilent pas avec Base UI (retirés) ; les blocs `@efferd` autres que `dashboard-1` à `dashboard-5` et `app-shell-3` demandent `EFFERD_REGISTRY_TOKEN`. « David valide la liste des blocs » : la liste reste à arrêter.
4. **Temps** : il reste 14 jours pour #3 à #13 ; l'ordre de coupe de David s'applique.

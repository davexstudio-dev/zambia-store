# DESIGN.md : ZAMBIA STORE

> Profil de marque et de design du projet. Lu par l'agent avant toute modification d'interface (skill `brand-design-system`).
> Chaque décision porte un statut : **[validé]** (dit par le propriétaire, avec la date) ou **[proposé]** (choix de l'agent, à valider).
> Questions ouvertes en fin de fichier. Le vocabulaire fait foi dans `GLOSSARY.md`.

## 1. Produit et public

- **Produit** : boutique en ligne de tee-shirts personnalisables (couleur, taille, matière, style, quantité), paiement hors du site avec preuve, suivi, SAV. [validé, spec #1]
- **Utilisateurs** : clientes et clients en Côte d'Ivoire, sur téléphone, souvent pressés et en déplacement ; un administrateur unique.
- **Appareils et réseau** : téléphones d'entrée de gamme, 360 px de large, connexion mobile limitée ; l'onglet du navigateur peut être déchargé quand la cliente passe sur Wave ou Orange Money. [proposé]
- **Langues et écritures** : français (défaut) et anglais ; la police couvre `latin` et `latin-ext`.

## 2. Enjeu de confiance

- **Le site ne doit jamais laisser croire** qu'un paiement est débité en ligne (la validation est manuelle), ni qu'une fonction simulée est réelle, ni qu'un numéro de paiement de démonstration est vrai. L'énoncé TECHUNIV sanctionne ce mélange. [validé]
- **Risques d'imitation** : la charte s'inspire de `maison-du-foot.com` (extraction à 64 % de confiance) ; ne reprendre ni logo ni visuel.

## 3. Marque

- **Direction** : éditoriale et contrastée, thème clair [proposé] : surfaces blanches, texte `#090909`, bandeaux noirs, aplats jaune-vert `#DAFB56`, angles presque droits (0 à 3 px). Boutons à fond blanc et bordure noire (option B, section 7) ; le jaune-vert plein marque l'option active, l'ajout au panier et l'action du pied de page noir.
- **Personnalité** : franche, jeune, directe ; à éviter : luxe froid, bavarde, criarde.
- **Nom, logo, mascotte** : nom ZAMBIA STORE. Logo en usage : le Z jaune-vert sur carré noir, suivi du nom (`BrandLogo`, dans l'en-tête et les modals) [à confirmer par David].
- **Autres directions écartées** : thème sombre automatique (`prefers-color-scheme`), retiré : il n'était pas vérifié.

## 4. Modes de design (skill `impeccable`)

| Famille d'écrans | Mode | Remarque |
|---|---|---|
| Accueil, catalogue | Persuade | Prix FCFA dès la carte |
| Fiche produit, configurateur | Experience / Operate | 2D d'abord, 3D à la demande ; barre sticky d'achat |
| Panier, commande, preuve, suivi | Operate | Aucune bulle flottante en bas : la zone basse mobile appartient à la barre d'achat |
| Blog, instructions de paiement, fil SAV | Read | 16 px minimum, `max-w-prose` |
| Administration | Operate | Liste responsive, état toujours dit en mot et en icône |

## 5. Contraintes dures (mesurées)

| Exigence | Seuil | Contrôle |
|---|---|---|
| Cible tactile | 44 px | `measure-touch-targets.js` (skill) |
| Contraste du texte courant | 7:1 | `npm run check:contrast` |
| Contraste du texte | 4,5:1 | idem |
| Composants et focus | 3:1 | idem |
| Texte courant mobile | 16 px, interligne 1,6 | revue |
| Thème sombre | non (thème clair unique) | `globals.css` sans `.dark` ; les classes `dark:` sont neutralisées |
| Hors ligne | consultation seule du catalogue et du coffre local déjà chargés (ADR 0007) | `e2e/navigation.spec.ts` |
| Lighthouse mobile (accueil, fiche produit) | performance et accessibilité ≥ 90 | Lighthouse |
| Three.js | 0 octet dans le bundle initial de la fiche | `next build` + analyse |

## 6. Jetons et typographie

- **Jetons** : `src/app/globals.css` (`:root`), exposés par `@theme inline`.
- **Règle de la couleur primaire** [validé par la revue du 25/12/2026, à confirmer par David] : `--primary` (`#DAFB56`) est **réservé aux surfaces pleines**, avec `--primary-foreground` (`#090909`) : 16,99:1. Sur fond blanc, `#DAFB56` ne fait que **1,17:1** : jamais en `text-primary`, `border-primary`, lien, case cochée ou étape active. Pour ces usages : `--accent-ink` (`#090909`, 19,91:1 sur blanc) ; une option sélectionnée combine `border-2 border-accent-ink` et une pastille ou un fond `--primary`. Le variant `link` du bouton shadcn utilise `text-accent-ink underline`.
- **Palette** : `--background` blanc, `--foreground` `#090909`, `--muted-foreground` `#595959` (7,00:1), `--input` `#6b6b6b` (5,33:1), `--ring` `#090909`, `--border` `#e4e4e0` (séparateur décoratif).
- **Statuts de commande** : reçue, validée, en suivi, annulée ; chacun avec une icône et un mot (jetons `status-*` et `status-*-bg` quand les atomes seront écrits).
- **Badges de transparence** (atome `TransparencyBadge`) : `DÉMO` (fonction réelle, données fictives : icône étiquette, contour pointillé) et `SIMULÉ` (fonction non connectée : icône laboratoire, plus une phrase d'explication au-dessus de la section). Les deux ne se mélangent jamais.
- **Police** : Montserrat visée par la charte [proposé], auto-hébergée via `next/font/google` (`latin`, `latin-ext`) ; Geist reste en place d'ici là (`--font-sans`). Montserrat sert aux titres, prix, badges et boutons ; le texte long reste à 16 px minimum.
- **Chiffres** : `tabular-nums` sur le prix FCFA, le sélecteur de quantité, les sous-totaux du panier et les numéros Mobile Money et RIB, pour que rien ne saute à la mise à jour.
- **Fiche produit mobile de référence** [proposé, inspiré du gabarit e-commerce mobile PSG collector, sans reprise de visuel ni de marque] :
  - **Galerie 2D** : hauteur bornée à `min(52vh, 360px)` sur mobile (360–430 px) pour laisser le titre et le prix visibles au-dessus de la ligne de flottaison ; vignettes multi-angles (face, dos, côté, détail) en dessous. Une vraie photo du produit remplace la silhouette quand elle existe.
  - **Position du prix** : `PriceFcfa` (`tabular-nums`, `text-2xl font-bold`) juste sous le titre produit et le badge `DÉMO`, avant les sélecteurs.
  - **Sélecteurs de taille** : grille rectangulaire 4–5 colonnes, boutons `min-h-11` (44 px minimum), bordure `border-2 border-accent-ink` et fond `--accent` sur la taille sélectionnée ; enchaînement d'une autre taille en un tap.
  - **Barre sticky basse** : collée en bas du viewport (`sticky bottom-0`), fond `--background` avec bordure supérieure `--border`, affichant le total « Prix total FCFA » à gauche et le bouton principal plein `--primary` / `--primary-foreground` « Ajouter au panier » à droite. Aucune bulle flottante en bas.
  - **Commande groupée** : bouton secondaire ouvrant un tiroir bas (`Modal`) permettant d'ajouter et de supprimer des lignes (couleur validée, matière, coupe, taille, quantité) avec total cumulé.

### Relevé comparatif de la fiche mobile de référence

Mesuré le 29/12/2026 sur la fiche « Maillot PSG Fourth 2026/2027 » de `maison-du-foot.com`, fenêtre de 390 × 844 px. Aucun visuel ni texte n'est repris. La colonne ZAMBIA STORE donne les valeurs du code, sans nouvelle mesure à l'écran.

| Point | Référence (mesuré) | ZAMBIA STORE |
|---|---|---|
| Galerie | 375 × 355 px, 4 images, avant le titre | `min(52vh, 360px)` de haut, 4 vues (face, dos, côté, détail) |
| Prix | Sous le titre, à 723 px du haut de page | Sous le titre |
| Tailles | 5 pastilles de 31 px de haut | Boutons de 44 px au moins |
| Ajout au panier | 44 px de haut, à 1505 px du haut, dans le flux de la page | Barre collée en bas, total et bouton toujours visibles |
| Personnalisation | Flocage, nom et numéro | Couleur, matière, coupe, taille, quantité ; commande groupée par lignes |

Les croquis du client n'ont pas été fournis : aucun écran n'a été vérifié contre eux.

## 7. Composants

- **Génériques** : `src/components/atoms` (shadcn, famille Base UI comme techuniv ; installés par `pnpm dlx shadcn@latest add <nom>`).
- **Métier** : atomes (`PriceFcfa`, pastille de couleur, badge de statut, `TransparencyBadge`), molécules, organismes (configurateur, panier, frise de suivi), gabarits (public, administration).
- **Configurateur à deux vitesses** : standard par défaut (une couleur, une taille, quantité, barre sticky « Prix total FCFA » + « Ajouter au panier ») ; mode « Commande groupée » dans un tiroir bas (`Modal`), une ligne par couleur, matière, coupe et taille.\n- **Vue 3D** : tee-shirt extrudé à la demande, orientable au doigt, à la souris et au clavier ; épaisseur selon le grammage de la matière ; rotation automatique coupée si les animations sont réduites ; mention « modèle simplifié ».\n- **Carte et étude après commande** : la carte de félicitations est toujours affichée ; l'étude a son propre bouton d'envoi et garde la saisie en cas d'échec.
- **En-tête mobile** : logo, lecteur de musique discret (muet par défaut), sélecteur FR | EN, panier avec compteur ; accès SAV et suivi de commande dans l'en-tête, le menu et le pied de page.
- **Boutons** [option B validée par David, 28/12/2026 ; finition proposée le 29/12/2026] : « Console compacte », coins carrés, bordure noire de 2 px, fond blanc. L'ombre noire offset au survol est réservée au bouton primaire ; formulaires, cartes et panneaux n'en portent jamais. Focus : contour noir de 2 px, décalé de 2 px. Tailles tactiles `touch` (48 px) et `touch-sm` (44 px). Option active d'un filtre ou d'un onglet : variante `selected` (bordure noire de 2 px et fond `--primary`), face à `outline`, avec `aria-pressed` ou `aria-selected`.
- **Modal** [demandé par David, 29/12/2026] : `Modal`, seul composant de fenêtre et de tiroir du site public et de la connexion. En-tête commun : logo (`BrandLogo` par défaut, prop `logo`), croix de fermeture de 44 px, puis titre (`title`). Position `center`, `right`, `left` ou `bottom`. Bordure noire de 2 px, sans ombre. Échap, la croix et un clic à côté ferment ; le focus revient au bouton d'ouverture. L'atome `Sheet` reste réservé à la barre latérale de l'administration.
- **Bandeau de consentement** [validé par David, plan P1] : `ConsentBanner`, sous l'en-tête, dans le flux de la page : jamais flottant, rien en bas du mobile. Deux boutons de même taille tactile, « Accepter » et « Seulement le catalogue ». Une fonction verrouillée affiche `ConsentPrompt` à sa place (ADR 0006).
- **Badge réseau** [validé par David, plan P1] : `NetworkBadge`, bandeau noir d'une ligne sous l'en-tête, mot et icône, région `status` annoncée. Absent quand tout va bien.
- **Pages d'erreur** : `ErrorView` (FR/EN), bouton « Réessayer » et retour à l'accueil, sans détail technique.
- **Tiroir du panier** [demandé par David, 29/12/2026] : `CartDrawer`, à droite, pleine largeur sur mobile et 448 px ensuite. Il s'ouvre depuis l'en-tête et après un ajout. Lignes, quantités et total, puis « Commander » vers le formulaire de la page Panier, qui reste accessible seule.
- **États animés** : `ActionButton` (chargement, succès, erreur). Même bordure et même largeur dans tous les états ; couleurs par les jetons `--success` et `--destructive`.
- **Champs** : `FormField` et `FormTextarea` (libellé, 48 px, 16 px, aide et erreur reliées au champ).
- **Lien Studio** [proposé] : `StudioLink`, sur fond noir (vignette de motif, inversion au survol).
- **Suivi de commande** [validé par David, 28/12/2026] : chronologie (`OrderTimeline`), chaque étape porte ses détails et son action.
- **SAV** [message d'abord validé par David le 28/12/2026 ; champs séparés demandés le 29/12/2026] : le message, puis l'objet sur toute la largeur, puis numéro de commande et e-mail côte à côte dès 640 px. Chaque champ a sa bordure, 16 px de marge intérieure et un contour de focus de 2 px.
- **Studio** [validé par David, 28/12/2026] : établi, réglages à côté d'un grand aperçu.
- **Connexion** [proposé, 29/12/2026] : deux volets, panneau noir avec le Z de la marque, puis formulaire sans carte. Il n'existe pas de connexion cliente : la commande se fait sans compte.
- **Pied de page** [option B validée par David, 29/12/2026] : `SiteFooter`, « Suivi d'abord ». Fond noir, un champ « Numéro de commande » qui ouvre `/suivi` prérempli, puis une ligne de liens. Le champ est absent des pages de suivi et de SAV, qui ont déjà le leur.
- **Accueil** [composition Cabine + Rayon choisie par David, 29/12/2026] : `HomeContent`. D'abord la « Cabine » : une grande pièce, le choix de la coupe et de la couleur, le prix et le lien vers la fiche produit. Ensuite le « Rayon » : les coupes côte à côte. Une seule couleur choisie teinte les deux et passe à la fiche produit (`?color=`). Sans produit publié, le Rayon montre les quatre coupes du glossaire, sans prix ni lien. Le Rayon montre huit produits au plus, puis un lien vers le catalogue ; deux produits de même coupe y portent leur nom. Coupe et prix affichés sont ceux présélectionnés sur la fiche.
- **Page de démonstration** : `/design-system`, `noindex`.

## 8. Registres shadcn autorisés

Preset shadcn `bQrg5vGkK` (Base UI, style Lyra, Hugeicons, Montserrat), appliqué le 26/12/2026 sur demande de David, puis adapté aux jetons de la section 6 (thème clair unique, rayon 3 px, `--primary` réservé aux surfaces pleines).

| Espace de noms | Statut | Remarque |
|---|---|---|
| `@shadcn` | autorisé | composants de base |
| `@efferd` | autorisé (demandé par David) | blocs du tableau de bord (`app-shell-3`, `dashboard-4`). Seuls `dashboard-1` à `dashboard-5` et `app-shell-3` sont gratuits ; les autres demandent `EFFERD_REGISTRY_TOKEN` (jamais dans le dépôt) |
| `@shadcnblocks` | autorisé (demandé par David) | blocs e-commerce. Écrits pour Radix : `ecommerce-navbar1` et `ecommerce-footer1` ne compilent pas avec Base UI (essayés, retirés) ; adapter chaque bloc à la main |
| `@react-bits` | autorisé (demandé par David) | `BlurText` installé (molécule) |
| `@reui`, `@shadcndesign`, `@beste-ui`, `@shadcnstore`, `@arc` | autorisés (demandés par David) | déclarés dans `components.json`, aucun bloc installé. `@arc` (`witharc.co`) ne publie pas d'index : installer par nom exact |

Règle : relire chaque élément avant installation ; les blocs arrivent avec leurs couleurs, textes et images de démonstration, à remplacer par les jetons, le français et le vocabulaire de `GLOSSARY.md`.

## 9. Vocabulaire et voix

- **Glossaire** : `GLOSSARY.md` fait foi. Jamais « référence de suivi » : on dit **numéro de commande** (public) et **code de suivi** (secret).
- **Personne** : vouvoiement [proposé]. **Plafond de phrase** : 15 mots.
- **Textes à reprendre tels quels** : « Aucun paiement n'est débité en ligne ; la validation est manuelle. »

## 10. Commandes de vérification

```
npm run check:contrast
npm run lint
npm run typecheck
npm run dev
```

## 11. Questions ouvertes

- Confirmer Montserrat et le vouvoiement ; confirmer le logo Z ou en fournir un autre.
- Valider la règle `--primary` / `--accent-ink` avec David.
- Les croquis du client restent à fournir.

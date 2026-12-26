# ZAMBIA STORE

Boutique de tee-shirts (unis classiques et oversize), projet du test TECHUNIV.
Livraison prévue le samedi 9 janvier 2027 à 10 h (Abidjan).

## Technologies

- Next.js (App Router) et TypeScript
- Tailwind CSS
- Déploiement sur Vercel

## Installation

```bash
pnpm install
echo "ADMIN_PASSWORD=change-me-please" > .env.local   # variables décrites dans .env.schema
pnpm dev
```

Le site tourne sur http://localhost:3000, l'administration sur `/admin`.

## Tests et sécurité

Installer Chromium une fois avec `pnpm exec playwright install chromium`, puis lancer `pnpm build` et `pnpm test:e2e` : Playwright démarre le build sur le port 3102 et teste le parcours existant sur ordinateur et mobile. La boutique et son administration restent des squelettes ; les parcours de commande ne sont pas encore disponibles. En CI, le navigateur est installé avec ses dépendances système ; `pnpm audit --audit-level=high` vérifie les dépendances et CodeQL analyse le code JavaScript et TypeScript.

## Fonctions

| Fonction                                                                     | État                            |
| ---------------------------------------------------------------------------- | ------------------------------- |
| Base du projet (accueil, `/admin` en squelette)                              | Réalisée                        |
| Catalogue, personnalisation, panier, quantités                               | À faire                         |
| Noms commerciaux des couleurs validés dans l'admin                           | À faire                         |
| Multilingue, lecteur musical, blog                                           | À faire                         |
| Formulaire de motivation d'achat, carte de félicitations                     | À faire                         |
| Suivi de commande, prix total, reçu téléchargeable, instructions de paiement | À faire                         |
| 3D en rotation 360°                                                          | À faire                         |
| Essayage, photo en vidéo, designs générés, publication sur les réseaux       | Simulés et documentés (à faire) |

## Choix de conception

- Une app Next.js par projet, administration sous `/admin`.
- Aucun secret dans le dépôt : les clés vont dans `.env.local` en local et dans les variables d'environnement de Vercel.

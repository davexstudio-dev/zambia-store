# ZAMBIA STORE

Boutique de tee-shirts (unis classiques et oversize), projet du test TECHUNIV.
Livraison prévue le samedi 9 janvier 2027 à 10 h (Abidjan).

## Technologies

- Next.js (App Router) et TypeScript
- Tailwind CSS
- Déploiement sur Vercel

## Installation

```bash
npm install
cp .env.example .env.local
npm run dev
```

Le site tourne sur http://localhost:3000, l'administration sur `/admin`.

## Fonctions

| Fonction | État |
| --- | --- |
| Base du projet (accueil, `/admin` en squelette) | Réalisée |
| Catalogue, personnalisation, panier, quantités | À faire |
| Noms commerciaux des couleurs validés dans l'admin | À faire |
| Multilingue, lecteur musical, blog | À faire |
| Formulaire de motivation d'achat, carte de félicitations | À faire |
| Suivi de commande, prix total, reçu téléchargeable, instructions de paiement | À faire |
| 3D en rotation 360° | À faire |
| Essayage, photo en vidéo, designs générés, publication sur les réseaux | Simulés et documentés (à faire) |

## Choix de conception

- Une app Next.js par projet, administration sous `/admin`.
- Aucun secret dans le dépôt : les clés vont dans `.env.local` en local et dans les variables d'environnement de Vercel.

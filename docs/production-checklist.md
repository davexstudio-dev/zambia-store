# Mise en production : actions du propriétaire

Aucune de ces actions n'est faite par la fusion du code. Elles touchent des services distants.

## 1. Base de données

- [ ] Appliquer toutes les migrations de `drizzle/` (`pnpm db:migrate`, `DATABASE_URL` dans l'environnement du shell).
- [ ] Si du contenu de démonstration est voulu : `pnpm db:seed`.

## 2. Supabase Storage

- [ ] Le bucket `payment-proofs` existe, est **privé** et limité à **5 Mo**.

## 3. Supabase Auth

- [ ] Inscription publique désactivée.
- [ ] Confirmation de l'e-mail exigée.
- [ ] Un seul compte administrateur, confirmé, dont l'e-mail est `ADMIN_EMAIL`.

## 4. Variables Vercel

- [ ] `DATABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (lues au build : redéployer après tout changement)
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `ADMIN_EMAIL`
- [ ] `CRON_SECRET`
- [ ] `SITE_URL` : l'adresse exacte que les clientes visitent (schéma, hôte, port). Une mutation venue d'une autre origine est refusée ; les adresses `VERCEL_URL`, de branche et de production sont aussi acceptées.
- [ ] `TRUSTED_PROXY` : à laisser vide sur Vercel (détecté seul). Voir « Adresse IP et limite de débit ».
- [ ] `EMAIL_MODE`, `EMAIL_FROM`, `RESEND_API_KEY` (`EMAIL_MODE=live` seulement après vérification du domaine dans Resend)
- [ ] `PAYMENT_WAVE_NUMBER`, `PAYMENT_ORANGE_MONEY_NUMBER`, `PAYMENT_MTN_MOMO_NUMBER`, `PAYMENT_BANK_IBAN`

## 5. Vérifications

- [ ] Sur la pile locale : `E2E_REQUIRE_SUPABASE=1 pnpm test:e2e`.
- [ ] Après déploiement : `/api/health` répond 200.
- [ ] Les réponses portent `Content-Security-Policy` et `Strict-Transport-Security`.
- [ ] L'envoi d'une preuve de paiement fonctionne (la CSP n'autorise que l'origine Supabase configurée au build).

## Adresse IP et limite de débit

Les en-têtes d'adresse ne sont lus que s'ils sont garantis :

- sur Vercel : `x-vercel-forwarded-for` puis `x-real-ip` ;
- hors Vercel avec `TRUSTED_PROXY=1` : `x-real-ip`, puis le **dernier** élément de `x-forwarded-for`, et `x-forwarded-host` / `x-forwarded-proto` pour l'origine. Ne l'activer que si le proxy **écrase** ces en-têtes et que l'application n'est joignable que par lui ;
- sinon : aucun. Tous les visiteurs partagent alors la même limite (30 requêtes par minute).

- [ ] Hébergement hors Vercel : `TRUSTED_PROXY=1` et proxy vérifié.

Une seconde limite porte sur la cible (20 essais par quart d'heure pour le compte administrateur, une commande ou une demande SAV), quelle que soit l'adresse. Contrepartie : qui connaît l'e-mail administrateur ou un numéro de dossier peut le bloquer un quart d'heure.

Si un autre proxy est placé **devant Vercel**, les clientes partagent son adresse : ce montage n'est pas pris en charge.

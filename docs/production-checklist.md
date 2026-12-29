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
- [ ] `SITE_URL`
- [ ] `EMAIL_MODE`, `EMAIL_FROM`, `RESEND_API_KEY` (`EMAIL_MODE=live` seulement après vérification du domaine dans Resend)
- [ ] `SETTINGS_ENCRYPTION_KEY` : 64 caractères hexadécimaux (32 octets, `openssl rand -hex 32`), marquée sensible, en production et en préversion. Le serveur refuse de démarrer sans elle. La changer rend les coordonnées de paiement illisibles : les ressaisir ensuite.

## 5. Coordonnées de paiement

- [ ] Après le déploiement, saisir les numéros Wave, Orange Money, MTN MoMo et l'IBAN dans `/admin/parametres`. Tant qu'ils manquent, les clientes voient des valeurs fictives marquées DÉMO.
- [ ] Retirer de Vercel les anciennes variables `PAYMENT_*`, qui ne sont plus lues.

## 6. Vérifications

- [ ] Sur la pile locale : `E2E_REQUIRE_SUPABASE=1 pnpm test:e2e`.
- [ ] Après déploiement : `/api/health` répond 200.
- [ ] Le tableau de bord `/admin` affiche le mode e-mail attendu (`SANDBOX` ou `LIVE`).
- [ ] Les réponses portent `Content-Security-Policy` et `Strict-Transport-Security`.
- [ ] L'envoi d'une preuve de paiement fonctionne (la CSP n'autorise que l'origine Supabase configurée au build).

## Adresse IP et limite de débit

Sur Vercel, l'adresse cliente vient de `x-vercel-forwarded-for` puis `x-real-ip` ; `x-forwarded-for` est ignoré. Si un autre proxy est placé devant l'application, ou si elle est hébergée ailleurs, ce proxy doit **écraser** ces en-têtes, sinon la limite de débit se contourne.

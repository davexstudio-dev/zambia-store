# 0008. CSP avec `unsafe-inline` pour les scripts

## Contexte

L'audit de la PR #34 demande de remplacer `script-src 'unsafe-inline'` par des nonces. Next.js n'applique un nonce qu'à une page rendue à la requête : sa documentation (`content-security-policy.md`) déclare le Partial Prerendering incompatible avec une CSP à nonces, les scripts de la coquille statique n'en ayant pas. Or le site utilise `cacheComponents` (PPR). L'option expérimentale SRI couvre les fichiers externes, pas les scripts que Next.js écrit dans la page.

## Décision

- Garder le prérendu et `script-src 'self' 'unsafe-inline'`.
- Refuser les gestionnaires d'évènements inline avec `script-src-attr 'none'`.
- Garder les autres directives strictes : `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `connect-src` limité au site et à Supabase.

## Conséquences

- Une injection HTML pourrait encore exécuter un élément `<script>` et lire le coffre local. La défense reste l'échappement de React : pas de `dangerouslySetInnerHTML` sur une donnée saisie.
- À revoir si Next.js permet les nonces avec le prérendu, ou si le site abandonne celui-ci.

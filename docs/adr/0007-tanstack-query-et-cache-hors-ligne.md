# 0007. TanStack Query et cache hors ligne sélectif

## Contexte

Les panneaux appelaient l'API avec `useEffect` et `fetch`, sans cache ni invalidation. Les clientes sont sur un réseau mobile instable.

## Décision

- Toutes les lectures et écritures client passent par TanStack Query et `@orpc/tanstack-query`. Les clés dérivent du contrat (`src/lib/query/orpc.ts`).
- `staleTime` : 30 s, 5 min pour le catalogue. `gcTime` : 24 h. Une écriture hors ligne échoue tout de suite : elle n'est jamais rejouée plus tard.
- Persistance (après accord) des seules requêtes `catalog.listDetails` et `colors.listPublic`, dans `localStorage`, 24 h au plus.
- Les recherches par code secret sont des mutations : ni le code ni la réponse ne restent en cache. Le coffre local garde en plus le dernier statut et le total, sans nom ni coordonnées.
- `public/sw.js` (production, après accord) met en cache les fichiers `/_next/static` et quelques pages publiques. Jamais `/admin`, `/rpc`, `/api`, `/sav` ni une requête autre que GET.
- L'en-tête affiche « Hors ligne » (`navigator.onLine`) ou « Connexion perdue » (requête restée sans réponse).

## Conséquences

- Hors ligne, les prix affichés peuvent dater ; le serveur recalcule toujours le total à la commande.
- Une page jamais consultée en ligne affiche une page de repli.
- Changer la stratégie de cache demande de renommer le cache dans `public/sw.js`.
- Un worker désinscrit peut encore servir les pages ouvertes : il n'écrit que si son cache existe, pour qu'un retrait du consentement (ADR 0006) reste effectif.

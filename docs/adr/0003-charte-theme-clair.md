# 0003. Charte graphique à thème clair unique

## Contexte

La boutique vise une identité visuelle nette et contrastée (voir `DESIGN.md`), avec le jaune-vert `#dafb56` (`--primary`) réservé aux surfaces pleines.

## Décision

L'application utilise un thème clair unique (pas de `.dark`). Sur fond blanc, liens, textes et bordures sélectionnées utilisent `--accent-ink` (`#090909`). Les polices sont `Montserrat` (sans) et `Geist Mono` (mono). Les contrastes (y compris les étiquettes des graphiques) sont vérifiés automatiquement par `pnpm check:contrast`.

## Conséquences

- Un test échoue si une couleur en dur apparaît dans les pages, molécules, organismes ou gabarits.
- Le risque d'un contraste insuffisant (`#dafb56` sur blanc = 1,17:1) est bloqué en CI.

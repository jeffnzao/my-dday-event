# Rapport de déploiement

## Contrôles Git

- Branche : `main`.
- Remote : `origin` → `jeffnzao/my-dday-event`.
- Commit fonctionnel poussé : `cd80a4a9bb9f006a04687c40de98e883b017e27d`.
- URL GitHub : `https://github.com/jeffnzao/my-dday-event/commit/cd80a4a9bb9f006a04687c40de98e883b017e27d`.
- Aucun `git push --force` utilisé.
- Modifications préexistantes conservées.

## Supabase

- Projet lié : `bhflobtwyqyejtoqbcih` (`my-dday-event`).
- L’URL configurée localement et le projet lié correspondent.
- Toutes les migrations locales sont désormais alignées avec l’historique distant, jusqu’à `202612010003`.
- Migrations appliquées dans cette mission :
  - `202611270001_visual_editor.sql`
  - `202611270002_visual_collections_themes.sql`
  - `202612010001_quote_email_notifications.sql`
  - `202612010002_restore_catalog.sql`
  - `202612010003_owner_media_compatibility.sql`
- Les migrations sont additives ou relâchent des contraintes pour cohabiter avec le schéma existant ; aucune suppression globale ou réinitialisation n’a été utilisée.
- Aucun instantané physique n’était listé par l’offre Supabase. Une sauvegarde logique ciblée des produits, paramètres, médias et pages a été créée hors du dépôt avant le push.

## Catalogue après migration

- 137 produits.
- 137 produits actifs.
- 137 produits renvoyés par `get_public_catalog`.
- 11 catégories présentes.
- 62 produits avec photographie réelle.
- 83 fichiers WebP associés.

## Résultats locaux

- `npm run test:catalog` : réussi.
- `npm run test:security` : réussi.
- `npm run test:visual` : réussi.
- `npm run typecheck` : réussi.
- `npm run build` : réussi.
- `git diff --check` : réussi.
- Routes admin sans session : `401`, vérifié localement.
- Catalogue local : `137`, statut `200`.
- Page dynamique inexistante : `404`.
- Propriétaires avec rôle `owner` après compatibilisation : 1/1.
- Insertion média par URL : réussie.
- Liens de galerie orphelins après suppression d’une collection de contrôle : 0.

## Vercel

Le CLI Vercel n’était pas authentifié dans ce checkout, mais l’intégration Git a déployé le commit poussé sur `main`.

- URL Production : `https://my-dday-event.vercel.app/`
- Nouvelle route `/api/admin/pages` : protégée par une réponse `401` en Production.
- Catalogue Production : `137` références renvoyées.
- Page dynamique de contrôle : `200`, puis supprimée.
- Collection publique de contrôle : visible via l’API, puis supprimée.
- Média de contrôle téléversé dans le bucket privé : accessible via son endpoint, puis supprimé.
- Le test temporaire n’a créé aucune demande client et n’a envoyé aucun e-mail.

Aucune URL Preview distincte n’a pu être relevée avec le CLI local. Il reste à réaliser une vérification manuelle propriétaire connectée pour la navigation de l’interface, ainsi qu’un test Resend uniquement après configuration de `RESEND_API_KEY` et `RESEND_FROM_EMAIL`.

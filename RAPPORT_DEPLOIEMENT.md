# Rapport de déploiement

## Contrôles Git

- Branche : `main`.
- Remote : `origin` → `jeffnzao/my-dday-event`.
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

Le CLI Vercel n’est pas authentifié localement et aucun projet n’est lié dans ce checkout. Le flux de connexion a démarré mais n’a pas été validé.

Par conséquent, aucun Preview ou déploiement Production n’est annoncé dans ce rapport. Le commit et le push Git peuvent être réalisés, puis la propriétaire devra authentifier Vercel ou demander le déploiement automatique Git.

Après déploiement Preview, les contrôles à réaliser sont :

1. catalogue à 137 références ;
2. associations des 62 références photographiées ;
3. demande de devis et état de notification ;
4. connexion propriétaire ;
5. upload réel dans la médiathèque ;
6. collection, thème et galerie ;
7. création, aperçu, publication et dépublication d’une page ;
8. accès administrateur refusé à un visiteur.

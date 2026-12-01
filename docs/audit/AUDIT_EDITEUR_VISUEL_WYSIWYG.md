# Audit — Éditeur visuel WYSIWYG MY DDAY EVENT

## Architecture existante

Le projet utilise Next.js 16 avec React, Supabase Auth, les tables `owner_users`, `products`, `catalog_settings`, `site_content`, `requests` et `request_items`, et les routes API administratives existantes.

## Authentification

L’autorisation est vérifiée côté serveur par `lib/supabase/owner.ts` avec :

1. `supabase.auth.getUser()`;
2. présence de l’utilisateur dans `owner_users`;
3. rôle `owner` dans `app_metadata.role` ou `app_metadata.roles`.

La route `GET /api/admin/session` expose uniquement un booléen propriétaire au client.

## Composants publics étudiés

- `components/layout/SiteShell.tsx`
- `components/layout/Header.tsx`
- `components/layout/Footer.tsx`
- `components/home/HomePage.tsx`
- `components/catalog/CatalogBrowser.tsx`
- `components/catalog/CatalogProductCard.tsx`
- `components/catalog/CollectionPage.tsx`
- `components/inspiration/WeddingsPage.tsx`
- `components/shared/Photo.tsx`

## Intégration choisie

Le travail reste limité aux champs existants explicitement autorisés :

- surtitre de la page d’accueil ;
- titre principal ;
- accent du titre ;
- accroche ;
- description ;
- titre d’introduction ;
- accent d’introduction ;
- trois paragraphes d’introduction.

Les modifications ne sont pas appliquées à tous les textes arbitraires du site.

## Produit

Les cartes produits réutilisent `app/api/admin/products/route.ts`. La commande propriétaire permet de modifier le nom, la description, la catégorie, le prix, le statut tarifaire, la photo principale, le texte alternatif et l’activité.

Les identifiants, variantes, contenus de pack et limites existantes ne sont pas remplacés par l’interface.

## Médias

Une médiathèque centralisée est préparée dans `media_assets`. Elle accepte des URL locales/HTTPS et, si `MDDAY_MEDIA_BUCKET` pointe vers un bucket déjà existant après audit, un téléversement Supabase Storage protégé. Aucun bucket n’est créé automatiquement.

## Séparation brouillon/publication

Une migration locale `202611270001_visual_editor.sql` prépare les tables `wysiwyg_drafts` et `wysiwyg_publication_log`. Elle n’est pas appliquée à Supabase. Publication du contenu d’accueil : réutilise `site_content.home_content`. Brouillon : utilisera `wysiwyg_drafts.home_content` après application de la migration.

## Sécurité

- aucune commande propriétaire affichée à un visiteur ;
- contrôle serveur obligatoire pour toutes les routes sensibles ;
- clé service réservée au serveur ;
- aucun HTML arbitraire accepté ;
- champs limités par longueurs ;
- RLS prévue pour les nouvelles tables ;
- aucun mot de passe ou secret ajouté.

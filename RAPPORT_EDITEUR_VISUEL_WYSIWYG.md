# Rapport de l’éditeur visuel propriétaire

## État général

L’éditeur est conçu pour que la propriétaire travaille sans modifier de JSON, de code ou de fichier. Les commandes restent invisibles aux visiteurs non autorisés.

## Contrôles serveur

Toutes les routes d’administration appellent `getOwnerSession()` côté serveur. Elles exigent :

1. une session Supabase authentifiée ;
2. une ligne dans `owner_users` ;
3. le rôle `owner` dans les métadonnées de l’utilisateur.

Tests locaux : les routes d’administration de pages, collections, médias et demandes répondent `401` sans session.

## Fonctionnalités implémentées

- Barre flottante propriétaire et mode édition.
- Édition inline des textes d’accueil.
- Enregistrement d’un brouillon et publication séparés.
- Édition et création de produits de catalogue.
- Médiathèque avec recherche, import réel depuis l’ordinateur, aperçu, réutilisation et suppression sécurisée.
- Une image utilisée ne peut pas être supprimée.
- Suppression du fichier Storage lorsque le média n’est plus utilisé.
- Création, modification, masquage, suppression et ordre des collections.
- Photo de couverture et galerie de collection.
- Éléments de collection avec sélection d’un produit existant ou d’un contenu éditorial.
- Création, modification, masquage, suppression et ordre des thèmes de mariage.
- Galerie propre à chaque thème.
- Gestion de pages avec adresse URL, titre, modèles de section, ordre, aperçu, brouillon, publication et dépublication.
- Refus d’une page vide et d’une adresse entrant en conflit avec une route existante.

## Types de sections

- Bannière avec image.
- Texte et image.
- Galerie.
- Grille de collections.
- Grille de produits.
- Présentation d’un thème.
- Section de texte.
- Appel à l’action.

## Compatibilité Supabase

Le projet utilisait déjà les tables `media_assets`, `galleries`, `gallery_media` et `site_pages` dans la migration distante `202611250004`. La migration visuelle utilise `visual_gallery_media` pour ses galeries éditoriales afin de ne pas casser le schéma existant.

Le bucket privé `my-dday-media` existe dans le projet lié et est utilisé par défaut.

## Limites restantes

- Les écrans ont été compilés et les refus d’accès testés localement.
- Une vérification manuelle propriétaire en Preview reste nécessaire pour les gestes de téléversement, création et publication, car aucune session propriétaire n’est disponible dans les outils locaux.
- Les migrations visuelles sont appliquées dans Supabase mais le nouveau code n’est pas encore déployé sur Vercel.

# Rapport de restauration du catalogue

## Résultat vérifié

- Documents ODT source : 10 documents de catalogue et images, plus le document d’instructions inclus dans le lot.
- Références documentaires : **137 fiches** réparties dans 11 catégories.
- Références avec tarif direct : **133**.
- Références tarifées uniquement par variantes : **4** compositions saisonnières, avec 8 variantes au total.
- Cela explique l’écart constaté entre 133 et 137 : 133 comptait les fiches portant un tarif direct, alors que le catalogue contient 4 fiches parents supplémentaires.
- Références dans Supabase après réconciliation : **137 actives**.
- Références visibles par l’API publique : **137**.
- Produits avec photographie réelle associée : **62**.
- Fichiers photo WebP associés : **83**.
- Doublons d’identifiant : **0**.
- Références à confirmer visuellement : **75**.
- Illustrations SVG provisoires à remplacer : **8**.

La migration `202612010002_restore_catalog.sql` est additive : elle insère les références absentes, met à jour les 137 références documentées et ne supprime ni ne désactive aucune ligne hors de ce périmètre.

## Répartition par source

- entree-accueil : 7 (SITE 1  ENTREE.odt)
- salle-ceremonie : 21 (LA SALLE.odt)
- allee-centrale : 6 (ALLEE CENTRALE ET ASSISES.odt)
- chaises-assises : 7 (ALLEE CENTRALE ET ASSISES.odt)
- tables : 35 (SITE   LES TABLES.odt)
- coin-photo : 26 (COIN FOTO A PERSONNALISER ET LES FLEURS.odt)
- fleurs : 9 (COIN FOTO A PERSONNALISER ET LES FLEURS.odt)
- accessoires : 6 (LES ASSESSOIRS ,AUTRES ET BUFFET.odt)
- autres-decoration : 8 (LES ASSESSOIRS ,AUTRES ET BUFFET.odt)
- buffet : 4 (LES ASSESSOIRS ,AUTRES ET BUFFET.odt)
- coin-mariee : 8 (coin marié pret à EMPORTER.odt)

## Photos

Les 62 associations photographiques fiables ont été établies d’après la proximité texte/image et la séquence extraite des ODT. Aucune image disponible n’a été attribuée arbitrairement à plusieurs produits. Les images générées ou absentes restent explicitement signalées dans l’interface par « Photo à remplacer » ; elles ne sont pas comptées comme photographies réelles.

## Table de réconciliation

| Référence | Nom | Catégorie | Prix source | Prix enregistré | Photo attendue | Photo actuellement associée | Statut | Source documentaire |
|---|---|---|---:|---:|---|---|---|---|
| panneau-bienvenue-plexiglas-fleurs | Panneau de bienvenue plexiglas personnalisé avec composition florale | entree-accueil | 60 € | 60 € | /images/products/catalogue/entree-accueil/panneau-bienvenue-plexiglas-fleurs.webp | /images/products/catalogue/entree-accueil/panneau-bienvenue-plexiglas-fleurs.webp | conforme | SITE 1  ENTREE.odt
| panneau-bienvenue-blanc-fleurs | Panneau de bienvenue blanc avec composition florale | entree-accueil | 70 € | 70 € | /images/products/catalogue/entree-accueil/panneau-bienvenue-blanc-fleurs.webp | /images/products/catalogue/entree-accueil/panneau-bienvenue-blanc-fleurs.webp | conforme | SITE 1  ENTREE.odt
| miroir-accueil-fleurs | Miroir d’accueil personnalisé avec composition florale | entree-accueil | 100 € | 100 € | /images/products/catalogue/entree-accueil/miroir-accueil-fleurs.webp<br>/images/products/catalogue/entree-accueil/miroir-accueil-fleurs-2.webp | /images/products/catalogue/entree-accueil/miroir-accueil-fleurs.webp | conforme | SITE 1  ENTREE.odt
| chevalet-dore | Chevalet doré | entree-accueil | 12 € | 12 € | À fournir ou à confirmer | Aucune photo | manquant | SITE 1  ENTREE.odt
| plan-table-blanc-fleurs | Plan de table blanc avec composition florale | entree-accueil | 180 € | 180 € | /images/products/catalogue/entree-accueil/plan-table-blanc-fleurs.webp | /images/products/catalogue/entree-accueil/plan-table-blanc-fleurs.webp | conforme | SITE 1  ENTREE.odt
| plan-table-plexiglas-fleurs | Plan de table plexiglas avec composition florale | entree-accueil | 120 € | 120 € | /images/products/catalogue/entree-accueil/plan-table-plexiglas-fleurs.webp | /images/products/catalogue/entree-accueil/plan-table-plexiglas-fleurs.webp | conforme | SITE 1  ENTREE.odt
| potelets-dore-corde | Potelets dorés — pack de 2 | entree-accueil | 12 € | 12 € | /images/products/catalogue/entree-accueil/potelets-dore-corde.webp | /images/products/catalogue/entree-accueil/potelets-dore-corde.webp | conforme | SITE 1  ENTREE.odt
| arche-ronde-doree | Arche ronde dorée | salle-ceremonie | 20 € | 20 € | /images/products/catalogue/salle-ceremonie/arche-ronde-doree.webp<br>/images/products/catalogue/salle-ceremonie/arche-ronde-doree-2.webp | /images/products/catalogue/salle-ceremonie/arche-ronde-doree.webp | conforme | LA SALLE.odt
| arche-ronde-blanche | Arche ronde blanche | salle-ceremonie | 20 € | 20 € | /images/products/catalogue/salle-ceremonie/arche-ronde-blanche-2.webp | /images/products/catalogue/salle-ceremonie/arche-ronde-blanche-2.webp | conforme | LA SALLE.odt
| arche-carree-blanche | Arche carrée blanche | salle-ceremonie | 20 € | 20 € | /images/products/catalogue/salle-ceremonie/arche-carree-blanche-2.webp | /images/products/catalogue/salle-ceremonie/arche-carree-blanche-2.webp | conforme | LA SALLE.odt
| arche-carree-doree | Arche carrée dorée | salle-ceremonie | 20 € | 20 € | /images/products/catalogue/salle-ceremonie/arche-carree-doree.webp | /images/products/catalogue/salle-ceremonie/arche-carree-doree.webp | conforme | LA SALLE.odt
| rideau-blanc-3m | Rideau blanc — 3 m | salle-ceremonie | 15 € | 15 € | À fournir ou à confirmer | Aucune photo | manquant | LA SALLE.odt
| rideaux-lumineux-blancs-3m | Rideaux lumineux blancs — 3 m | salle-ceremonie | 25 € | 25 € | À fournir ou à confirmer | Aucune photo | manquant | LA SALLE.odt
| rideau-bleu-roi-3m | Rideau bleu roi — 3 m | salle-ceremonie | 15 € | 15 € | /images/products/catalogue/salle-ceremonie/rideau-bleu-roi-3m.webp | /images/products/catalogue/salle-ceremonie/rideau-bleu-roi-3m.webp | conforme | LA SALLE.odt
| rideaux-croises-blancs | Rideaux croisés blancs | salle-ceremonie | 30 € | 30 € | /images/products/catalogue/salle-ceremonie/rideaux-croises-blancs.webp<br>/images/products/catalogue/salle-ceremonie/rideaux-croises-blancs-2.webp<br>/images/products/catalogue/salle-ceremonie/rideaux-croises-blancs-3.webp | /images/products/catalogue/salle-ceremonie/rideaux-croises-blancs.webp | conforme | LA SALLE.odt
| rideaux-croises-beige | Rideaux croisés beiges | salle-ceremonie | 40 € | 40 € | /images/products/catalogue/salle-ceremonie/rideaux-croises-beige.webp<br>/images/products/catalogue/salle-ceremonie/rideaux-croises-beige-2.webp | /images/products/catalogue/salle-ceremonie/rideaux-croises-beige.webp | conforme | LA SALLE.odt
| structure-rideau | Structure de rideau | salle-ceremonie | 20 € | 20 € | À fournir ou à confirmer | Aucune photo | manquant | LA SALLE.odt
| structure-rideaux-croises | Structure pour rideaux croisés | salle-ceremonie | 28 € | 28 € | /images/products/catalogue/salle-ceremonie/structure-rideaux-croises.webp | /images/products/catalogue/salle-ceremonie/structure-rideaux-croises.webp | conforme | LA SALLE.odt
| arche-romantique-doree | Arche romantique dorée — 2 m | salle-ceremonie | 18 € | 18 € | /images/products/catalogue/salle-ceremonie/arche-romantique-doree-2.webp | /images/products/catalogue/salle-ceremonie/arche-romantique-doree-2.webp | conforme | LA SALLE.odt
| arche-coeur | Arche cœur | salle-ceremonie | 18 € | 18 € | /images/products/catalogue/salle-ceremonie/arche-coeur.webp<br>/images/products/catalogue/salle-ceremonie/arche-coeur-2.webp | /images/products/catalogue/salle-ceremonie/arche-coeur.webp | conforme | LA SALLE.odt
| arche-nuptiale-260 | Arche nuptiale — 2,60 m | salle-ceremonie | 22 € | 22 € | /images/products/catalogue/salle-ceremonie/arche-nuptiale-260.webp<br>/images/products/catalogue/salle-ceremonie/arche-nuptiale-260-2.webp | /images/products/catalogue/salle-ceremonie/arche-nuptiale-260.webp | conforme | LA SALLE.odt
| arche-cathedrale-200 | Arche cathédrale — 2 m | salle-ceremonie | 22 € | 22 € | /images/products/catalogue/salle-ceremonie/arche-cathedrale-200-2.webp | /images/products/catalogue/salle-ceremonie/arche-cathedrale-200-2.webp | conforme | LA SALLE.odt
| arche-cathedrale-240 | Arche cathédrale — 2,40 m | salle-ceremonie | 30 € | 30 € | À fournir ou à confirmer | Aucune photo | manquant | LA SALLE.odt
| arche-ronde-beauty-ouverte | Arche ronde Beauty ouverte | salle-ceremonie | 40 € | 40 € | /images/products/catalogue/salle-ceremonie/arche-ronde-beauty-ouverte.webp<br>/images/products/catalogue/salle-ceremonie/arche-ronde-beauty-ouverte-2.webp | /images/products/catalogue/salle-ceremonie/arche-ronde-beauty-ouverte.webp | conforme | LA SALLE.odt
| arche-elegante | Arche élégante | salle-ceremonie | 50 € | 50 € | /images/products/catalogue/salle-ceremonie/arche-elegante.webp | /images/products/catalogue/salle-ceremonie/arche-elegante.webp | conforme | LA SALLE.odt
| arche-ovale-blanche-2m | Arche ovale blanche — 2 m | salle-ceremonie | 10 € | 10 € | /images/products/catalogue/salle-ceremonie/arche-ovale-blanche-2m.webp | /images/products/catalogue/salle-ceremonie/arche-ovale-blanche-2m.webp | conforme | LA SALLE.odt
| arche-hexagone-bois | Arche hexagonale en bois | salle-ceremonie | 40 € | 40 € | /images/products/catalogue/salle-ceremonie/arche-hexagone-bois.webp<br>/images/products/catalogue/salle-ceremonie/arche-hexagone-bois-3.webp | /images/products/catalogue/salle-ceremonie/arche-hexagone-bois.webp | conforme | LA SALLE.odt
| socle-transparent | Socle transparent | salle-ceremonie | 14 € | 14 € | À fournir ou à confirmer | Aucune photo | manquant | LA SALLE.odt
| tapis-ceremonie-blanc-30m | Tapis de cérémonie blanc — 30 m | allee-centrale | 90 € | 90 € | /images/products/catalogue/allee-centrale/tapis-ceremonie-blanc-30m.webp<br>/images/products/catalogue/allee-centrale/tapis-ceremonie-blanc-30m-2.webp | /images/products/catalogue/allee-centrale/tapis-ceremonie-blanc-30m.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| tapis-ceremonie-rouge-30m | Tapis de cérémonie rouge — 30 m | allee-centrale | 80 € | 80 € | /images/products/catalogue/allee-centrale/tapis-ceremonie-rouge-30m.webp<br>/images/products/catalogue/allee-centrale/tapis-ceremonie-rouge-30m-2.webp | /images/products/catalogue/allee-centrale/tapis-ceremonie-rouge-30m.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| arche-fleurie-entree-260 | Arche fleurie d’entrée — 2,60 m | allee-centrale | 200 € | 200 € | /images/products/catalogue/allee-centrale/arche-fleurie-entree-260.webp | /images/products/catalogue/allee-centrale/arche-fleurie-entree-260.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| boule-fleurs-colonne-doree | Boule de fleurs pour allée et colonne dorée | allee-centrale | 15 € | 15 € | /images/products/catalogue/allee-centrale/boule-fleurs-colonne-doree.webp | /images/products/catalogue/allee-centrale/boule-fleurs-colonne-doree.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| boule-fleurs-colonne-transparente | Boule de fleurs pour allée et colonne transparente | allee-centrale | 18 € | 18 € | /images/products/catalogue/allee-centrale/boule-fleurs-colonne-transparente.webp | /images/products/catalogue/allee-centrale/boule-fleurs-colonne-transparente.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| pack-allee | Pack allée | allee-centrale | 110 € | 110 € | /images/products/catalogue/allee-centrale/pack-allee.webp | /images/products/catalogue/allee-centrale/pack-allee.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| nappe-ronde-blanche-280 | Nappe ronde blanche — 280 cm | tables | 9 € | 9 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| nappe-rectangulaire-400 | Nappe de table rectangulaire blanche — 400 cm | tables | 9 € | 9 € | À fournir ou à confirmer | Illustration provisoire : /images/products/illustration-nappe-rectangulaire.svg | association incorrecte | SITE   LES TABLES.odt
| nappe-ronde-elegante-marie | Nappe de table ronde élégante pour table marié | tables | 15 € | 15 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| nappe-rectangulaire-elegante-marie | Nappe de table rectangulaire élégante pour table marié | tables | 18 € | 18 € | /images/products/catalogue/tables/nappe-rectangulaire-elegante-marie.webp<br>/images/products/catalogue/tables/nappe-rectangulaire-elegante-marie-2.webp | /images/products/catalogue/tables/nappe-rectangulaire-elegante-marie.webp | conforme | SITE   LES TABLES.odt
| chemin-mousseline-rose-peche | Chemin de table en mousseline — rose pêche | tables | 6 € | 6 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| chemin-mousseline-vert-sauge | Chemin de table en mousseline — vert sauge | tables | 6 € | 6 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| chemin-mousseline-bleu-roi | Chemin de table en mousseline — bleu roi | tables | 6 € | 6 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| chemin-satin-dore | Chemin de table en satin doré | tables | 3 € | 3 € | /images/products/catalogue/tables/chemin-satin-dore.webp | /images/products/catalogue/tables/chemin-satin-dore.webp | conforme | SITE   LES TABLES.odt
| chemin-satin-rouge | Chemin de table en satin rouge | tables | 3 € | 3 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| chemin-gaze-coton | Chemin de table en gaze de coton | tables | 4 € | 4 € | À fournir ou à confirmer | Illustration provisoire : /images/products/illustration-chemin-gaze-coton.svg | association incorrecte | SITE   LES TABLES.odt
| serviette-tissu-blanche | Serviette en tissu blanche | tables | 0,5 € | 0,5 € | À fournir ou à confirmer | Illustration provisoire : /images/products/illustration-serviette-blanche.svg | association incorrecte | SITE   LES TABLES.odt
| serviette-tissu-vert-sauge | Serviette en tissu vert sauge | tables | 0,5 € | 0,5 € | À fournir ou à confirmer | Illustration provisoire : /images/products/illustration-serviette-vert-sauge.svg | association incorrecte | SITE   LES TABLES.odt
| rond-serviette-dore | Rond de serviette doré | tables | 0,3 € | 0,3 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| centre-table-bas-dore | Centre de table bas doré | tables | 4 € | 4 € | /images/products/catalogue/tables/centre-table-bas-dore.webp | /images/products/catalogue/tables/centre-table-bas-dore.webp | conforme | SITE   LES TABLES.odt
| centre-table-bas-blanc | Centre de table bas blanc | tables | 4 € | 4 € | /images/products/catalogue/tables/centre-table-bas-blanc.webp | /images/products/catalogue/tables/centre-table-bas-blanc.webp | conforme | SITE   LES TABLES.odt
| centre-table-haut-transparent-60 | Centre de table haut transparent — 60 cm | tables | 10 € | 10 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| centre-table-haut-dore-80 | Centre de table haut doré — 80 cm | tables | 10 € | 10 € | /images/products/catalogue/tables/centre-table-haut-dore-80.webp | /images/products/catalogue/tables/centre-table-haut-dore-80.webp | conforme | SITE   LES TABLES.odt
| vase-trompette-50 | Vase trompette — 50 cm | tables | 8 € | 8 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| chandelier-transparent-86 | Chandelier transparent — 86 cm | tables | 15 € | 15 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| chandelier-dore-50 | Chandelier doré — 50 cm | tables | 10 € | 10 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| bougeoir-transparent-tailles | 3 bougeoirs transparents — plusieurs tailles | tables | 4,5 € | 4,5 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| bougeoir-dore-tailles | 3 bougeoirs dorés — plusieurs tailles | tables | 3,6 € | 3,6 € | /images/products/catalogue/tables/bougeoir-dore-tailles.webp | /images/products/catalogue/tables/bougeoir-dore-tailles.webp | conforme | SITE   LES TABLES.odt
| vase-cylindrique-verre-tailles | 3 vases cylindriques en verre — plusieurs tailles | tables | 6 € | 6 € | /images/products/catalogue/tables/vase-cylindrique-verre-tailles.webp | /images/products/catalogue/tables/vase-cylindrique-verre-tailles.webp | conforme | SITE   LES TABLES.odt
| soliflore | Soliflore | tables | 0,95 € | 0,95 € | À fournir ou à confirmer | Illustration provisoire : /images/products/illustration-soliflore.svg | association incorrecte | SITE   LES TABLES.odt
| soliflore-fleurs-artificielles | Soliflore avec fleurs artificielles | tables | 6 € | 6 € | À fournir ou à confirmer | Illustration provisoire : /images/products/illustration-soliflore-fleurs.svg | association incorrecte | SITE   LES TABLES.odt
| vase-boheme-elance | Vase bohème élancé | tables | 1,1 € | 1,1 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| photophore-verre | Photophore en verre | tables | 0,8 € | 0,8 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| porte-bougie-suspendre | Porte-bougie en verre à suspendre | tables | 1,1 € | 1,1 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| composition-centre-table-ete | Composition florale de centre de table — été | tables | 2 variantes tarifées | Variantes 40/50 cm | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| composition-centre-table-hiver | Composition florale de centre de table — hiver | tables | 2 variantes tarifées | Variantes 40/50 cm | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| composition-centre-table-printemps | Composition florale de centre de table — printemps | tables | 2 variantes tarifées | Variantes 40/50 cm | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| composition-centre-table-automne | Composition florale de centre de table — automne | tables | 2 variantes tarifées | Variantes 40/50 cm | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| numero-table-moderne | Numéro de table moderne | tables | 3 € | 3 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| miroir-centre-table-plexiglas-50 | Miroir de centre de table en plexiglas — 50 cm | tables | 9 € | 9 € | À fournir ou à confirmer | Aucune photo | manquant | SITE   LES TABLES.odt
| lampe-doree | Lampe dorée | tables | 3,9 € | 3,9 € | /images/products/catalogue/tables/lampe-doree.webp | /images/products/catalogue/tables/lampe-doree.webp | conforme | SITE   LES TABLES.odt
| housse-chaise | Housse de chaise | chaises-assises | 1 € | 1 € | À fournir ou à confirmer | Aucune photo | manquant | ALLEE CENTRALE ET ASSISES.odt
| noeud-voilage | Nœud en voilage | chaises-assises | 0,6 € | 0,6 € | À fournir ou à confirmer | Aucune photo | manquant | ALLEE CENTRALE ET ASSISES.odt
| decor-floral-chaise | Décor floral de chaise | chaises-assises | 2,9 € | 2,9 € | À fournir ou à confirmer | Aucune photo | manquant | ALLEE CENTRALE ET ASSISES.odt
| banquette-beige | Banquette beige | chaises-assises | 40 € | 40 € | /images/products/catalogue/chaises-assises/banquette-beige.webp | /images/products/catalogue/chaises-assises/banquette-beige.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| canape-coquillage | Canapé coquillage | chaises-assises | 90 € | 90 € | /images/products/catalogue/chaises-assises/canape-coquillage.webp | /images/products/catalogue/chaises-assises/canape-coquillage.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| canape-beige | Canapé beige | chaises-assises | 150 € | 150 € | /images/products/catalogue/chaises-assises/canape-beige.webp | /images/products/catalogue/chaises-assises/canape-beige.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| pouf | Pouf | chaises-assises | 10 € | 10 € | /images/products/catalogue/chaises-assises/pouf.webp | /images/products/catalogue/chaises-assises/pouf.webp | conforme | ALLEE CENTRALE ET ASSISES.odt
| fond-arque | Fond arqué | coin-photo | 49 € | 49 € | /images/products/catalogue/coin-photo/fond-arque.webp<br>/images/products/catalogue/coin-photo/fond-arque-2.webp | /images/products/catalogue/coin-photo/fond-arque.webp | conforme | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| trio-arches-cathedrale | Trio d’arches cathédrales | coin-photo | 55 € | 55 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| trio-panneaux-luxe-blanc | Trio de panneaux Luxe blancs double face (avec et sans lumière) | coin-photo | 190 € | 190 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| panneau-blanc-ouvert | Panneau blanc ouvert | coin-photo | 40 € | 40 € | /images/products/catalogue/coin-photo/panneau-blanc-ouvert.webp | /images/products/catalogue/coin-photo/panneau-blanc-ouvert.webp | conforme | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| duo-panneaux-blancs-ouverts | Duo de panneaux blancs ouverts | coin-photo | 90 € | 90 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| trio-arches-nuptiales-blanches | Trio d’arches nuptiales blanches | coin-photo | 45 € | 45 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| mur-fleurs | Mur de fleurs | coin-photo | 290 € | 290 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| supports-vases-grandes-compositions | 2 supports et 2 vases avec grandes compositions florales blanches — 75 cm | coin-photo | 119 € | 119 € | /images/products/catalogue/coin-photo/supports-vases-grandes-compositions-2.webp | /images/products/catalogue/coin-photo/supports-vases-grandes-compositions-2.webp | conforme | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| colonnes-grandes-compositions-blanches | 2 colonnes avec grandes compositions florales blanches — 75 cm | coin-photo | 89 € | 89 € | /images/products/catalogue/coin-photo/colonnes-grandes-compositions-blanches.webp | /images/products/catalogue/coin-photo/colonnes-grandes-compositions-blanches.webp | conforme | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| colonnes-boules-fleurs-vives-55 | 2 colonnes avec boules de fleurs vives — 55 cm | coin-photo | 69 € | 69 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| colonnes-boules-fleurs-rouges-blanches-35 | 2 colonnes avec boules de fleurs rouges et blanches — 35 cm | coin-photo | 39 € | 39 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| colonnes-boules-gypsophile-35 | 2 colonnes avec boules de gypsophile — 35 cm | coin-photo | 39 € | 39 € | /images/products/catalogue/coin-photo/colonnes-boules-gypsophile-35.webp | /images/products/catalogue/coin-photo/colonnes-boules-gypsophile-35.webp | conforme | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| colonnes-boules-rose-champagne-45 | 2 colonnes avec boules de fleurs roses et champagne — 45 cm | coin-photo | 39 € | 39 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| supports-chandeliers-cristal-100 | 2 supports avec chandeliers en cristal — 100 cm | coin-photo | 109 € | 109 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| arche-fleurie-alba | Arche fleurie Alba | coin-photo | 175 € | 175 € | /images/products/catalogue/coin-photo/arche-fleurie-alba.webp | /images/products/catalogue/coin-photo/arche-fleurie-alba.webp | conforme | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| lustre | Lustre | coin-photo | 50 € | 50 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chandelier-cristal-dore-structure | Chandelier en cristal doré avec structure | coin-photo | 45 € | 45 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| deux-chandeliers-cristal-dore-structure | 2 chandeliers en cristal doré avec structure | coin-photo | 80 € | 80 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| grand-chandelier-oriental | Grand chandelier oriental | coin-photo | 40 € | 40 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| deux-grands-chandeliers-orientaux | 2 grands chandeliers orientaux | coin-photo | 75 € | 75 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chandelier-dore-120 | Chandelier doré — 1,20 m | coin-photo | 18 € | 18 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| deux-chandeliers-dores-120 | 2 chandeliers dorés — 1,20 m | coin-photo | 30 € | 30 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| neon-better-together | Néon Better Together | coin-photo | 22 € | 22 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| podium-lumineux-fleuri | Podium lumineux fleuri — 60 × 60 cm | coin-photo | 25 € | 25 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| moquette-blanche-3m | Moquette blanche — 3 m | coin-photo | 18 € | 18 € | À fournir ou à confirmer | Illustration provisoire : /images/products/illustration-moquette-blanche.svg | association incorrecte | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| tables-basses-gigognes | Tables basses gigognes | coin-photo | 30 € | 30 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-blanc-2m | Chemin floral blanc — 2 m × 40 cm | fleurs | 45 € | 45 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-rouge-2m | Chemin floral rouge — 2 m × 40 cm | fleurs | 45 € | 45 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-rose-2m | Chemin floral rose — 2 m × 40 cm | fleurs | 45 € | 45 € | /images/products/catalogue/fleurs/chemin-floral-rose-2m.webp | /images/products/catalogue/fleurs/chemin-floral-rose-2m.webp | conforme | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-nature-2m | Chemin floral nature — vert et blanc — 2 m × 40 cm | fleurs | 45 € | 45 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-blanc-1m | Chemin floral blanc — 1 m × 40 cm | fleurs | 25 € | 25 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-rouge-1m | Chemin floral rouge — 1 m × 40 cm | fleurs | 25 € | 25 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-rose-1m | Chemin floral rose — 1 m × 40 cm | fleurs | 25 € | 25 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-nature-1m | Chemin floral nature — 1 m × 40 cm | fleurs | 25 € | 25 € | À fournir ou à confirmer | Aucune photo | manquant | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| chemin-floral-1m-25 | Chemin floral — 1 m × 25 cm | fleurs | 12 € | 12 € | /images/products/catalogue/fleurs/chemin-floral-1m-25.webp | /images/products/catalogue/fleurs/chemin-floral-1m-25.webp | conforme | COIN FOTO A PERSONNALISER ET LES FLEURS.odt
| bougie-conique-blanche | Bougie conique blanche | accessoires | 0,4 € | 0,4 € | À fournir ou à confirmer | Illustration provisoire : /images/products/illustration-bougie-conique.svg | association incorrecte | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| bougie-led-blanche | Bougie LED blanche | accessoires | 1,9 € | 1,9 € | /images/products/catalogue/accessoires/bougie-led-blanche.webp<br>/images/products/catalogue/accessoires/bougie-led-blanche-2.webp | /images/products/catalogue/accessoires/bougie-led-blanche.webp | conforme | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| lettre-doree-25 | Lettre dorée — 25 cm | accessoires | 1,2 € | 1,2 € | /images/products/catalogue/accessoires/lettre-doree-25.webp | /images/products/catalogue/accessoires/lettre-doree-25.webp | conforme | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| papillon-lumineux | Papillon lumineux | accessoires | 28 € | 28 € | /images/products/catalogue/accessoires/papillon-lumineux.webp | /images/products/catalogue/accessoires/papillon-lumineux.webp | conforme | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| grand-noeud-decoration-rose-blanc | Grand nœud de décoration — 80 cm × 4 m | accessoires | 10 € | 10 € | /images/products/catalogue/accessoires/grand-noeud-decoration-rose-blanc.webp<br>/images/products/catalogue/accessoires/grand-noeud-decoration-rose-blanc-2.webp | /images/products/catalogue/accessoires/grand-noeud-decoration-rose-blanc.webp | conforme | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| grand-noeud-rouge | Grand nœud rouge — 50 cm × 3 m | accessoires | 8 € | 8 € | /images/products/catalogue/accessoires/grand-noeud-rouge.webp | /images/products/catalogue/accessoires/grand-noeud-rouge.webp | conforme | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| voilage-arche-ovale-2m | Voilage de fond pour arche ovale — 2 m | autres-decoration | 8 € | 8 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| voilage-arche-ronde-blanc | Voilage de fond blanc pour arche ronde | autres-decoration | 12 € | 12 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| panneaux-dores-pack-4 | Panneaux dorés — lot de 4 | autres-decoration | 3 € | 3 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| presentoirs-cylindriques-blancs-pack-5 | 5 présentoirs cylindriques blancs | autres-decoration | 69 € | 69 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| presentoirs-cylindriques-blancs-triple | Triple présentoir cylindrique blanc | autres-decoration | 49 € | 49 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| presentoirs-cylindriques-blancs-double | Double présentoir cylindrique blanc | autres-decoration | 29 € | 29 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| presentoir-cylindrique-blanc-75 | Présentoir cylindrique blanc — 75 cm | autres-decoration | 18 € | 18 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| neon-happy-birthday | Néon Happy Birthday | autres-decoration | 12 € | 12 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| cubes-blancs-grands-pack-5 | 5 grands cubes blancs — plusieurs tailles | buffet | 50 € | 50 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| cubes-blancs-grands-pack-10 | 10 grands cubes blancs — plusieurs tailles | buffet | 100 € | 100 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| distributeur-boisson-2l | Distributeur de boisson — 2 L | buffet | 10 € | 10 € | À fournir ou à confirmer | Aucune photo | manquant | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| fontaine-jus-lumineuse | Fontaine à jus lumineuse | buffet | 18 € | 18 € | /images/products/catalogue/buffet/fontaine-jus-lumineuse.webp | /images/products/catalogue/buffet/fontaine-jus-lumineuse.webp | conforme | LES ASSESSOIRS ,AUTRES ET BUFFET.odt
| coin-elena | Coin Elena | coin-mariee | 190 € | 190 € | /images/products/catalogue/coin-mariee/coin-elena.webp<br>/images/products/catalogue/coin-mariee/coin-elena-2.webp | /images/products/catalogue/coin-mariee/coin-elena.webp | conforme | coin marié pret à EMPORTER.odt
| coin-miranda | Coin Miranda | coin-mariee | 190 € | 190 € | /images/products/catalogue/coin-mariee/coin-miranda.webp<br>/images/products/catalogue/coin-mariee/coin-miranda-2.webp | /images/products/catalogue/coin-mariee/coin-miranda.webp | conforme | coin marié pret à EMPORTER.odt
| coin-elise | Coin Elise | coin-mariee | 310 € | 310 € | /images/products/catalogue/coin-mariee/coin-elise.webp | /images/products/catalogue/coin-mariee/coin-elise.webp | conforme | coin marié pret à EMPORTER.odt
| coin-beaute | Coin Beauty Heart | coin-mariee | 320 € | 320 € | /images/products/catalogue/coin-mariee/coin-beaute.webp<br>/images/products/catalogue/coin-mariee/coin-beaute-2.webp | /images/products/catalogue/coin-mariee/coin-beaute.webp | conforme | coin marié pret à EMPORTER.odt
| coin-lilas | Coin Lilas | coin-mariee | 360 € | 360 € | /images/products/catalogue/coin-mariee/coin-lilas.webp<br>/images/products/catalogue/coin-mariee/coin-lilas-2.webp | /images/products/catalogue/coin-mariee/coin-lilas.webp | conforme | coin marié pret à EMPORTER.odt
| coin-tiffany | Coin Tiffany | coin-mariee | 410 € | 410 € | /images/products/catalogue/coin-mariee/coin-tiffany.webp<br>/images/products/catalogue/coin-mariee/coin-tiffany-2.webp | /images/products/catalogue/coin-mariee/coin-tiffany.webp | conforme | coin marié pret à EMPORTER.odt
| coin-oriental | Coin Oriental | coin-mariee | 490 € | 490 € | /images/products/catalogue/coin-mariee/coin-oriental.webp | /images/products/catalogue/coin-mariee/coin-oriental.webp | conforme | coin marié pret à EMPORTER.odt
| coin-milana | Coin Milana | coin-mariee | 490 € | 490 € | /images/products/catalogue/coin-mariee/coin-milana.webp<br>/images/products/catalogue/coin-mariee/coin-milana-2.webp | /images/products/catalogue/coin-mariee/coin-milana.webp | conforme | coin marié pret à EMPORTER.odt |

## Cause identifiée de la disparition

La source locale TypeScript contenait déjà les 137 fiches, mais la base Supabase ne contenait que 7 lignes provenant de la migration précédente. Le endpoint public interroge exclusivement Supabase, ce qui expliquait la réduction affichée. La nouvelle migration réconcilie la base avec la source documentaire complète.

## Éléments restant à confirmer

1. 67 références n’ont pas de photographie documentée dans les nouveaux fichiers.
2. 8 illustrations provisoires demandées par les notes doivent être remplacées par de vraies photos dès leur mise à disposition.
3. Les associations non ambiguës issues des 62 fiches photographiées sont validées ; aucune association ambiguë n’a été inventée.
4. Les tarifs restent protégés par `display_prices_publicly = false` jusqu’à confirmation commerciale de la propriétaire.

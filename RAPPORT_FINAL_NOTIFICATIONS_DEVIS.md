# Rapport final — Notifications de devis

## Destinataire

- Destinataire propriétaire : `myddayevent@gmail.com`.
- La valeur est utilisée par le service, l’envoi initial, la nouvelle tentative et l’écran de configuration.
- `RESEND_FROM_EMAIL` reste distinct : il doit être une adresse expéditrice vérifiée sur le domaine configuré dans Resend.
- L’ancienne adresse de destination n’est plus utilisée comme valeur de secours.

## Fonctionnement

- La demande est enregistrée dans Supabase avant les notifications.
- Les notifications propriétaire et client ont chacune leur état.
- L’absence de configuration donne un état `not_configured` et une erreur compréhensible dans l’administration.
- Aucun succès n’est déclaré sans réponse positive de Resend contenant un identifiant.
- Une notification déjà envoyée n’est pas répétée grâce à la clé d’idempotence.
- Une notification en échec peut être relancée depuis l’espace propriétaire.

## Diagnostic et test

Une carte de configuration e-mail est visible dans l’espace propriétaire. Elle indique :

- la présence de `RESEND_API_KEY` ;
- la présence de `RESEND_FROM_EMAIL` ;
- le destinataire effectif ;
- les éléments manquants.

Le bouton « Envoyer un test réel » est désactivé tant que la configuration est incomplète. Lorsqu’il est activé, il appelle Resend et affiche l’identifiant retourné ; la boîte Gmail doit encore être vérifiée manuellement.

## État actuel

- Clé API : non configurée.
- Expéditeur : non configuré.
- Destinataire local : `myddayevent@gmail.com`.
- Une variable absente ou différente est refusée : aucun message ne sera envoyé vers une ancienne adresse de secours.
- Aucun e-mail réel envoyé.
- Aucun test Gmail simulé.

Pour réaliser le test de bout en bout, configurer dans Vercel :

1. `RESEND_API_KEY`
2. `RESEND_FROM_EMAIL`
3. `DDAY_EVENT_OWNER_EMAIL=myddayevent@gmail.com`

Puis valider le domaine Resend, cliquer sur « Envoyer un test réel », vérifier Gmail, soumettre une demande autorisée, puis vérifier séparément l’acceptation Resend et la réception des deux messages.

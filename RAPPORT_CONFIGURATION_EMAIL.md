# Rapport de configuration des e-mails

## Destinataire

- Destinataire propriétaire : `adakou.teko.abc@gmail.com`.
- Valeur par défaut définie côté serveur dans le service d’e-mail.
- La variable `DDAY_EVENT_OWNER_EMAIL` permet de remplacer ce destinataire sans modifier le code.

## État de l’intégration

Resend reste l’unique fournisseur utilisé. Aucune clé n’est stockée dans le client.

Variables attendues côté serveur :

- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `DDAY_EVENT_OWNER_EMAIL`

La demande est d’abord enregistrée dans Supabase. Deux états de notification persistants sont créés, un pour la propriétaire et un pour le client. L’échec du fournisseur ne supprime jamais la demande.

## Contenu des e-mails

La notification propriétaire contient :

- le numéro et la date de réception ;
- le statut initial ;
- les coordonnées disponibles du client ;
- la date, le type, le lieu et le nombre d’invités ;
- les produits, références, variantes, quantités et prix uniquement lorsqu’ils sont disponibles ;
- le souhait d’installation et les commentaires ;
- un lien vers l’espace propriétaire.

Le client reçoit une confirmation concise contenant le numéro, la date de l’événement et l’avertissement selon lequel la demande ne réserve pas le matériel.

## État des envois et relance

Les envois utilisent une clé d’idempotence Resend. Une notification déjà marquée `sent` n’est pas réémise.

Une tentative échouée conserve :

- le nombre de tentatives ;
- l’état `failed` ;
- l’erreur du fournisseur sans clé secrète ;
- la date de dernière tentative.

La propriétaire peut relancer les e-mails depuis le détail d’une demande.

## Test et configuration manquante

- Aucun e-mail de test réel n’a été envoyé afin de ne pas produire de fausse demande ou contacter un client.
- `RESEND_API_KEY` et `RESEND_FROM_EMAIL` ne sont pas configurés dans l’environnement local.
- Un envoi réel ne peut donc pas être annoncé.
- Pour activer la réception, renseigner dans Vercel les trois variables sans les préfixer `NEXT_PUBLIC_`, puis configurer dans Resend un domaine ou expéditeur vérifié.

Si Resend demande une validation DNS, ajouter exactement les enregistrements DKIM/SPF fournis par Resend au gestionnaire DNS du domaine, attendre la validation, puis utiliser cette adresse dans `RESEND_FROM_EMAIL`.

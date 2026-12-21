# Relance des devis

**Fichier :** [`01-relance-des-devis.json`](../workflows/01-relance-des-devis.json)
**Déclenchement :** chaque jour à 10 h

## Le problème

Un artisan envoie ses devis le soir et n'a pas le temps de les relancer. Une partie des devis sans réponse ne sont pas refusés : ils sont oubliés, ou le client attend qu'on le rappelle. Sans suivi, on ne sait pas non plus lesquels ont expiré.

## Ce que fait le workflow

1. Lit l'onglet **Devis** et ne garde que les devis au statut « envoyé » (ou sans statut).
2. Envoie la **relance 1** `jours_relance_1` jours après l'envoi (7 par défaut), puis la **relance 2** à `jours_relance_2` jours (14), au moins une semaine après la première.
3. Passé `validite_jours` (colonne du devis, sinon `validite_jours_defaut`), transmet le devis une fois à l'équipe pour un appel ou un classement, et le passe au statut « expiré ».
4. Une adresse invalide part en signalement : la relance est à faire par téléphone.

Les dates de relance sont notées dans le tableau : rien n'est envoyé deux fois, et un devis accepté ou refusé n'est plus relancé.

## À brancher

| Élément | Où |
| --- | --- |
| Délais | `Config` > `jours_relance_1`, `jours_relance_2`, `validite_jours_defaut` |
| Textes (balises `{client}`, `{numero}`, `{objet}`, `{montant}`, `{date_envoi}`, `{entreprise}`, `{telephone}`) | `Config` > `sujet_relance_1`, `message_relance_1`, `sujet_relance_2`, `message_relance_2` |
| Nom, téléphone, adresse de l'équipe | `Config` > `entreprise`, `telephone`, `equipe` |
| Lien du Google Sheet, compte Google, compte SMTP | `Config`, nœuds Google Sheets et e-mail |

## Mode test

À `true`, les relances et les expirations s'arrêtent sur *Aperçu sans envoi*, les signalements sur *Aperçu des signalements*.

## Limites

- Le statut du devis (accepté, refusé) doit être mis à jour dans le tableau, à la main ou par l'outil de devis.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : deux relances 1 (dont un devis daté au format 05/03/2027), une relance 2, un devis expiré transmis à l'équipe avec le nombre de relances, une adresse invalide signalée ; les devis acceptés, refusés ou trop récents ne sont pas touchés.

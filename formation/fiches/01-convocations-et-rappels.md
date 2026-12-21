# Convocations et rappels

**Fichier :** [`01-convocations-et-rappels.json`](../workflows/01-convocations-et-rappels.json)
**Déclenchement :** chaque jour à 9 h

## Le problème

Chaque stagiaire doit recevoir sa convocation avec les dates, les horaires et le lieu, et Qualiopi demande d'en garder la trace. Envoyées à la main, les convocations partent en retard, ou pas du tout pour les inscriptions de dernière minute, et les rappels de la veille sont oubliés.

## Ce que fait le workflow

1. Lit les onglets **Sessions** et **Inscriptions** du Google Sheet.
2. Envoie la **convocation** dès que la session commence dans `jours_convocation` jours ou moins (7 par défaut). Une inscription tardive est donc convoquée le jour même.
3. Envoie le **rappel** la veille (`jours_rappel`), seulement si la convocation est partie un autre jour : un stagiaire inscrit la veille ne reçoit pas deux messages.
4. Note la date de chaque envoi dans le tableau. Ces colonnes servent de preuve d'envoi, et relancer le workflow n'envoie rien deux fois.
5. Ignore les inscriptions et les sessions annulées. Une adresse invalide est signalée à l'équipe.

## À brancher

| Élément | Où |
| --- | --- |
| Lien du Google Sheet et compte Google | `Config` > `url_google_sheet`, nœuds *Lire les sessions*, *Lire les inscriptions*, *Noter l'envoi dans le tableau* |
| Textes de la convocation et du rappel (balises `{stagiaire}`, `{formation}`, `{date_debut}`, `{date_fin}`, `{horaires}`, `{lieu}`, `{formateur}`) | `Config` |
| Adresse de l'équipe, compte SMTP | `Config` > `equipe`, nœuds *Envoyer au stagiaire* et *Prévenir l'équipe* |

Colonnes attendues : voir le [README du secteur](../README.md#le-google-sheet).

## Mode test

À `true`, les messages s'arrêtent sur *Aperçu sans envoi* et les adresses invalides sur *Aperçu des signalements*. Rien n'est envoyé ni écrit.

## Limites

- Le programme ou le livret d'accueil ne sont pas joints : mettez un lien dans le texte du message.
- Pour une session à distance, le lien de visio est repris de la colonne `lien_visio` de la session.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : quatre convocations, dont une inscription de la veille, un rappel, une adresse invalide signalée, une inscription annulée et un rappel déjà envoyé ignorés. Un second test envoie réellement les six messages à un serveur SMTP local.

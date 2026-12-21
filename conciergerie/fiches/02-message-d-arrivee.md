# Message d'arrivée aux voyageurs

**Fichier :** [`02-message-d-arrivee.json`](../workflows/02-message-d-arrivee.json)
**Déclenchement :** chaque jour à 10 h

## Le problème

Envoyer l'adresse, le code de la boîte à clés et le Wi-Fi à chaque voyageur, deux jours avant son arrivée, dans sa langue. Fait à la main, c'est un copier-coller quotidien où l'on se trompe de code ou d'appartement.

## Ce que fait le workflow

1. Lit l'onglet **Réservations** du Google Sheet de la conciergerie.
2. Garde les voyageurs qui arrivent dans `jours_avant_arrivee` jours (2 par défaut), sans les réservations annulées ni celles déjà traitées.
3. Remplit le modèle de message en français ou en anglais selon la colonne `langue` (français par défaut pour les autres langues), avec les informations d'accès du logement.
4. Envoie le message, puis note la date d'envoi dans la colonne `message_arrivee_envoye`. Relancer le workflow n'envoie jamais deux fois le même message.
5. Une adresse e-mail invalide ou un logement inconnu part dans un e-mail récapitulatif à l'équipe, au lieu d'échouer en silence.

## À brancher

| Élément | Où |
| --- | --- |
| Lien du Google Sheet | `Config` > `url_google_sheet` |
| Compte Google | nœuds *Lire les réservations* et *Noter l'envoi dans le tableau* |
| Adresse, heure d'arrivée, code de boîte à clés, Wi-Fi, guide de chaque logement | `Config` > `logements` |
| Textes des messages (balises `{voyageur}`, `{logement}`, `{arrivee}`, `{adresse}`, `{heure_arrivee}`, `{code_boite}`, `{wifi_nom}`, `{wifi_mdp}`, `{lien_guide}`) | `Config` > `sujet_fr`, `message_fr`, `sujet_en`, `message_en` |
| Compte SMTP | nœuds *Envoyer le message au voyageur* et *Prévenir l'équipe* |

Colonnes attendues dans l'onglet **Réservations** : voir le [README du secteur](../README.md#le-google-sheet).

## Mode test

À `true`, les messages prêts s'arrêtent sur *Aperçu sans envoi* et les anomalies sur *Aperçu des anomalies* : rien n'est envoyé, rien n'est écrit dans le tableau.

## Limites

- Airbnb masque l'adresse e-mail réelle des voyageurs. Le workflow a besoin d'une adresse joignable : celle que donne votre outil de gestion (PMS), ou un relais de messagerie de la plateforme si vous en avez un.
- Les codes d'accès sont stockés dans `Config` : un export de ce workflow une fois rempli contient donc ces codes. Ne le partagez pas tel quel.
- Les exécutions réussies ne sont pas conservées (données personnelles) : seules les erreurs restent dans l'historique de n8n.

## Testé

Sur n8n 2.50 avec [`reservations.csv`](../donnees-fictives/reservations.csv) au 15 mars 2027 : un message en français, un en anglais, une adresse invalide signalée, une réservation annulée et une déjà traitée ignorées. La lecture et l'écriture dans Google Sheets sont remplacées par les données fictives pendant le test : ces deux nœuds sont à vérifier lors du branchement du compte Google.

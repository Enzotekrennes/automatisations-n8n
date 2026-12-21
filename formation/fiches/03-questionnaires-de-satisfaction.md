# Questionnaires de satisfaction à chaud et à froid

**Fichier :** [`03-questionnaires-de-satisfaction.json`](../workflows/03-questionnaires-de-satisfaction.json)
**Déclenchement :** chaque jour à 17 h

## Le problème

Qualiopi demande de recueillir l'appréciation des stagiaires. La plupart des organismes envoient le questionnaire « à chaud » en fin de session, et oublient le questionnaire « à froid » quelques semaines plus tard, qui est pourtant celui qui mesure ce que la formation a changé.

## Ce que fait le workflow

1. Envoie le questionnaire **à chaud** le jour de la fin de la session (le workflow tourne à 17 h).
2. Envoie le questionnaire **à froid** `jours_avant_questionnaire_froid` jours après la fin (60 par défaut).
3. Ajoute l'identifiant d'inscription au lien (`{id_inscription}`) : chaque réponse est rattachée à son stagiaire et à sa session sans lui redemander son nom.
4. Note les envois dans le tableau : chaque questionnaire ne part qu'une fois.
5. Rattrape les envois manqués des `rattrapage_jours` derniers jours (7 par défaut), mais pas au-delà : activer le workflow ne sollicite pas des stagiaires formés il y a deux ans.

## À brancher

| Élément | Où |
| --- | --- |
| Liens des deux questionnaires (Google Forms, Tally, Typeform...) | `Config` > `lien_questionnaire_chaud`, `lien_questionnaire_froid` |
| Textes des messages (balises `{stagiaire}`, `{formation}`, `{date_fin}`, `{lien}`) | `Config` |
| Lien du Google Sheet, compte Google, compte SMTP | `Config`, nœuds Google Sheets et e-mail |

La plupart des outils de formulaire acceptent un champ prérempli ou caché dans l'URL : utilisez-le pour `{id_inscription}`.

## Mode test

À `true`, les messages s'arrêtent sur *Aperçu sans envoi*.

## Limites

- Le workflow envoie les questionnaires ; il ne relance pas les stagiaires qui n'ont pas répondu et ne compile pas les résultats.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : deux questionnaires à chaud pour une session terminée trois jours plus tôt, un questionnaire à froid à 60 jours, et les envois déjà faits ignorés.

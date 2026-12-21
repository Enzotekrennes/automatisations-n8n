# Relance des dossiers incomplets

**Fichier :** [`02-relance-dossiers-incomplets.json`](../workflows/02-relance-dossiers-incomplets.json)
**Déclenchement :** chaque jour à 9 h 30

## Le problème

Avant une session, il faut la convention signée par l'entreprise et le questionnaire de positionnement rempli par le stagiaire : Qualiopi demande que les besoins et le niveau soient évalués en amont. Les relances se font de tête, et on découvre la veille qu'un dossier est incomplet.

## Ce que fait le workflow

1. Repère, pour les sessions des `fenetre_jours` à venir (21 par défaut), les inscriptions où il manque une pièce. Une cellule vide ou « non » compte comme une pièce manquante.
2. Envoie une relance par destinataire : l'entreprise pour ce qu'elle doit signer, le stagiaire pour ce qu'il doit remplir. Sans e-mail d'entreprise (financement personnel, CPF), tout part au stagiaire.
3. Ne relance pas la même inscription plus d'une fois tous les `intervalle_relance_jours` jours (3 par défaut). La date de la dernière relance est notée dans le tableau.
4. À `alerte_equipe_jours` du début (3 par défaut), envoie à l'équipe la liste des dossiers encore incomplets et des relances impossibles.

## À brancher

| Élément | Où |
| --- | --- |
| Pièces à surveiller : colonne du tableau, libellé, destinataire, lien éventuel | `Config` > `pieces_requises` |
| Texte de la relance (balises `{stagiaire}`, `{formation}`, `{date_debut}`, `{pieces}`) | `Config` > `sujet_relance`, `message_relance` |
| Lien du Google Sheet, compte Google, compte SMTP | `Config`, nœuds Google Sheets et e-mail |

Ajouter une pièce (attestation de prérequis, devis signé...) = ajouter une colonne au tableau et une ligne dans `pieces_requises`.

## Mode test

À `true`, les relances s'arrêtent sur *Aperçu des relances* et la synthèse sur *Aperçu de la synthèse*.

## Limites

- Le workflow lit l'état du tableau : quelqu'un doit cocher la pièce reçue, ou un autre outil (signature électronique, formulaire) doit remplir la colonne.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : trois relances (deux entreprises, un stagiaire en CPF avec le lien du questionnaire), une relance retenue parce que la précédente date de la veille, un dossier incomplet à J-1 et une adresse invalide remontés à l'équipe.

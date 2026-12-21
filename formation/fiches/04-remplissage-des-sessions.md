# Remplissage des sessions

**Fichier :** [`04-remplissage-des-sessions.json`](../workflows/04-remplissage-des-sessions.json)
**Déclenchement :** chaque lundi à 8 h

## Le problème

Une session sous le minimum d'inscrits coûte de l'argent si elle est maintenue, et de la crédibilité si elle est annulée trop tard. La décision doit se prendre à une date fixée à l'avance, ce qui suppose de suivre le remplissage de toutes les sessions chaque semaine.

## Ce que fait le workflow

1. Compte les inscrits de chaque session des `horizon_jours` à venir (45 par défaut), sans les inscriptions annulées.
2. Classe chaque session : sous le minimum, en bonne voie ou complète, d'après les colonnes `places_min` et `places_max`.
3. Calcule la date de décision : `delai_decision_jours` avant le début (14 par défaut).
4. Envoie à l'équipe un point hebdomadaire, avec en tête les sessions sous le minimum dont la date de décision tombe dans les deux semaines ou est dépassée.

## À brancher

| Élément | Où |
| --- | --- |
| Lien du Google Sheet et compte Google | `Config` > `url_google_sheet`, nœuds *Lire les sessions* et *Lire les inscriptions* |
| Horizon et délais | `Config` > `horizon_jours`, `delai_decision_jours`, `jours_avant_decision_urgente` |
| Adresse de l'équipe, compte SMTP | `Config` > `equipe`, nœud *Envoyer le point à l'équipe* |

## Mode test

À `true`, le point s'arrête sur *Aperçu sans envoi*.

## Limites

- Le workflow ne tient pas de liste d'attente et ne prévient pas les inscrits en cas de report : c'est une décision humaine.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : une session sous le minimum avec une date de décision dépassée, une autre dont la décision tombe dans quatorze jours, une session en bonne voie, une complète, et une session annulée ignorée.

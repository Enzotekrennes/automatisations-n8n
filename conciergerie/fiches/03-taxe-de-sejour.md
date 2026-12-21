# Taxe de séjour du mois

**Fichier :** [`03-taxe-de-sejour.json`](../workflows/03-taxe-de-sejour.json)
**Déclenchement :** le 2 de chaque mois à 8 h, pour le mois précédent

## Le problème

Chaque mois, il faut déclarer et reverser à la commune la taxe de séjour des réservations qui ne passent pas par une plateforme collectrice. Le calcul change selon que le logement est classé ou non, les mineurs sont exonérés, une taxe additionnelle s'ajoute, et un séjour peut chevaucher deux mois.

## Ce que fait le workflow

1. Lit l'onglet **Réservations** du Google Sheet.
2. Calcule la taxe de chaque séjour pour les nuits du mois :
   - **logement classé** : tarif fixe × adultes × nuits ;
   - **logement non classé** : pourcentage du prix par occupant et par nuit, plafonné, × adultes × nuits ;
   - taxe additionnelle (départementale, régionale) ajoutée en pourcentage.
3. Sépare ce que la conciergerie doit reverser de ce que les plateformes ont déjà collecté.
4. Envoie un récapitulatif par logement, avec le détail par réservation en CSV joint.

## À brancher

| Élément | Où |
| --- | --- |
| Lien du Google Sheet et compte Google | `Config` > `url_google_sheet`, nœud *Lire les réservations* |
| Classement et tarifs de chaque logement | `Config` > `logements` |
| Plateformes qui collectent elles-mêmes la taxe dans vos communes | `Config` > `plateformes_collectrices` |
| Destinataire, compte SMTP | `Config` > `destinataires`, nœud *Envoyer le récapitulatif* |

**Les tarifs fournis sont des exemples.** Chaque commune vote les siens : reprenez ceux de la délibération de la commune du logement, et vérifiez chaque année qu'ils n'ont pas changé.

## Mode test

À `true`, le récapitulatif et le CSV s'arrêtent sur *Aperçu sans envoi*. `mois` permet de recalculer un mois passé (format AAAA-MM).

## Limites

- Le montant de l'hébergement doit être saisi hors frais de ménage et hors taxes : c'est la base du calcul pour les logements non classés.
- Les autres cas d'exonération (saisonniers, hébergement d'urgence...) ne sont pas gérés : corrigez la ligne à la main.
- Le workflow prépare la déclaration, il ne la dépose pas sur la plateforme de la commune.

## Testé

Sur n8n 2.50 avec [`reservations.csv`](../donnees-fictives/reservations.csv) pour février 2027 : un séjour à cheval sur janvier et février (2 nuits sur 4 retenues), un logement non classé avec deux enfants exonérés, un logement classé, une réservation annulée exclue. 58,85 € à reverser et 11 € collectés par Airbnb, vérifiés au centime. Un second test envoie réellement l'e-mail et vérifie que le CSV arrive en pièce jointe.

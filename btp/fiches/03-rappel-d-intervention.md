# Rappel d'intervention et feuilles de route

**Fichier :** [`03-rappel-d-intervention.json`](../workflows/03-rappel-d-intervention.json)
**Déclenchement :** chaque jour à 16 h

## Le problème

Un client absent ou une pièce encombrée, c'est un déplacement perdu. Et chaque soir, quelqu'un envoie à chaque technicien ses adresses du lendemain par SMS.

## Ce que fait le workflow

1. Lit l'onglet **Interventions** et retient celles qui ont lieu d'ici au prochain jour travaillé (`jours_travailles`) : le vendredi, il prépare le samedi, le dimanche et le lundi.
2. Envoie à chaque client un rappel avec la date, le créneau, l'adresse, la nature des travaux et le nom du technicien. La date d'envoi est notée dans le tableau.
3. Envoie à chaque technicien sa feuille de route, triée par jour et par heure de début, avec adresse et téléphone des clients.
4. Signale au `planning` les clients sans e-mail, avec leur téléphone pour les appeler, et les techniciens sans adresse.

Les interventions annulées sont ignorées. Une intervention déjà rappelée reste sur la feuille de route mais n'est pas rappelée deux fois.

## À brancher

| Élément | Où |
| --- | --- |
| Jours travaillés (1 = lundi, 6 = samedi) | `Config` > `jours_travailles` |
| Texte du rappel (balises `{client}`, `{date}`, `{creneau}`, `{adresse}`, `{nature}`, `{technicien}`, `{telephone}`, `{entreprise}`) | `Config` > `sujet_rappel`, `message_rappel` |
| Adresse du planning, nom et téléphone | `Config` > `planning`, `entreprise`, `telephone` |
| Lien du Google Sheet, compte Google, compte SMTP | `Config`, nœuds Google Sheets et e-mail |

## Mode test

À `true`, les rappels s'arrêtent sur *Aperçu sans envoi*, les feuilles de route et la synthèse sur *Aperçu des feuilles de route*.

## Limites

- Le rappel part par e-mail. Pour un SMS, remplacer le nœud *Envoyer le rappel au client* par un nœud Twilio, Brevo ou OVH SMS : le texte est déjà prêt.
- L'ordre de la feuille de route suit les créneaux, pas un calcul d'itinéraire.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) :

- un lundi (15 mars 2027) : deux rappels, deux feuilles de route (dont une de trois interventions remises dans l'ordre des heures), un client sans e-mail signalé avec son téléphone ;
- un vendredi (19 mars) : le samedi et le lundi sont préparés ;
- envoi réel vers un serveur SMTP local : deux rappels, deux feuilles de route en HTML et la synthèse au planning.

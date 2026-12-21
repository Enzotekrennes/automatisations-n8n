# Alerte double réservation

**Fichier :** [`05-alerte-double-reservation.json`](../workflows/05-alerte-double-reservation.json)
**Déclenchement :** toutes les 2 heures

## Le problème

La synchronisation iCal entre plateformes a du retard. Deux voyageurs peuvent réserver le même logement aux mêmes dates sur Airbnb et Booking. Plus on s'en aperçoit tôt, plus il reste de solutions : reloger, annuler sans pénalité, proposer un autre bien.

## Ce que fait le workflow

1. Télécharge tous les calendriers iCal, logement par logement.
2. Compare les séjours à venir d'un même logement deux à deux, toutes plateformes confondues.
3. Un chevauchement déclenche une alerte par e-mail avec les plateformes et les dates en cause. Un départ et une arrivée le même jour ne sont pas un chevauchement.
4. Chaque conflit n'est signalé qu'une fois : le workflow s'en souvient et ne renvoie pas la même alerte toutes les deux heures.
5. Un calendrier injoignable est signalé dans la même alerte.

## À brancher

| Élément | Où |
| --- | --- |
| Liens iCal d'export de chaque logement | `Config` > `calendriers` |
| Destinataires de l'alerte, compte SMTP | `Config` > `destinataires`, nœud *Alerter l'équipe* |

## Mode test

À `true`, l'alerte s'arrête sur *Aperçu sans envoi*. La mémoire des alertes ne fonctionne qu'une fois le workflow activé : en exécution manuelle, n8n ne la conserve pas.

## Limites

- Si une plateforme réexporte les dates importées d'une autre plateforme, chaque réservation apparaît deux fois et tout devient un conflit. Ajoutez alors le texte de ces blocages (par exemple `Airbnb (Not available)`) dans `Config` > `resumes_ignores`.
- Le délai de mise à jour des exports iCal reste le même : le workflow détecte vite un conflit, il ne l'empêche pas. Seul un channel manager synchronisé par API l'empêche.

## Testé

Sur n8n 2.50 avec les calendriers de [`donnees-fictives/ical`](../donnees-fictives/ical) au 15 mars 2027 : le chevauchement entre Airbnb et Booking sur le Studio Vieux-Port est trouvé, l'enchaînement départ-arrivée du même jour ne déclenche rien, et le calendrier manquant est signalé.

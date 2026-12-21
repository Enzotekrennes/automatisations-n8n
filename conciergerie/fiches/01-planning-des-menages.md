# Planning des ménages

**Fichier :** [`01-planning-des-menages.json`](../workflows/01-planning-des-menages.json)
**Déclenchement :** chaque matin à 7 h

## Le problème

L'équipe de ménage doit savoir chaque jour quels logements libérer, et surtout lesquels accueillent de nouveaux voyageurs le jour même. Quand les réservations viennent de plusieurs plateformes, quelqu'un recopie les calendriers à la main, et une rotation oubliée finit en arrivée dans un logement sale.

## Ce que fait le workflow

1. Télécharge le calendrier iCal de chaque logement sur chaque plateforme.
2. Repère tous les départs des `horizon_jours` à venir (7 par défaut) : un départ = un ménage.
3. Signale les **rotations** : de nouveaux voyageurs arrivent le jour du départ.
4. Indique la prochaine arrivée de chaque logement, pour savoir quel ménage peut attendre.
5. Envoie le planning par e-mail à l'équipe. Un calendrier injoignable ne bloque pas les autres : il est listé en bas du message.

## À brancher

| Élément | Où |
| --- | --- |
| Liens iCal d'export de chaque logement (Airbnb, Booking, Abritel...) | `Config` > `calendriers` |
| Adresse de l'équipe ménage, adresse d'expédition | `Config` > `destinataires`, `expediteur` |
| Compte SMTP (Gmail, OVH, Brevo...) | nœud *Envoyer le planning à l'équipe* |

## Mode test

`mode_test` est à `true` à l'import : le workflow calcule le planning et s'arrête sur *Aperçu sans envoi*. Lancez-le à la main, vérifiez le résultat, puis passez `mode_test` à `false` et activez le workflow.

## Limites

- Les calendriers iCal ne donnent ni le nom des voyageurs ni leur heure d'arrivée : le planning dit *quel jour*, pas *à quelle heure*.
- Booking exporte toutes ses dates sous la forme « CLOSED - Not available » : un blocage posé à la main par le propriétaire compte aussi comme un séjour, donc comme un ménage.
- Les plateformes rafraîchissent leurs exports avec un délai (souvent de 30 minutes à quelques heures) : une réservation prise dans l'heure peut manquer.

## Testé

Sur n8n 2.50 avec les calendriers de [`donnees-fictives/ical`](../donnees-fictives/ical) au 15 mars 2027 : 4 ménages trouvés, dont une rotation, et le calendrier du Loft Panier, volontairement absent, est signalé. Un second test envoie réellement le planning à un serveur SMTP local.

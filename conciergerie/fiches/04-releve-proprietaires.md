# Relevé mensuel des propriétaires

**Fichier :** [`04-releve-proprietaires.json`](../workflows/04-releve-proprietaires.json)
**Déclenchement :** le 3 de chaque mois à 9 h, pour le mois précédent

## Le problème

Chaque propriétaire attend son relevé du mois : loyers, commissions, dépenses avancées, montant versé. Préparés dans un tableur puis copiés dans des e-mails, ces relevés prennent une demi-journée par mois et les erreurs se voient tout de suite chez le client.

## Ce que fait le workflow

1. Lit les onglets **Réservations** et **Dépenses** du Google Sheet.
2. Pour chaque propriétaire :
   - retient les loyers du mois au prorata des nuits, pour qu'un séjour à cheval sur deux mois soit partagé correctement ;
   - déduit les commissions des plateformes ;
   - déduit la commission de gestion, calculée sur le net ;
   - déduit les dépenses avancées du mois.
3. Envoie à chaque propriétaire un relevé lisible : résumé, taux d'occupation, détail des séjours et des dépenses. La conciergerie reçoit une copie.
4. Un mois sans location mais avec des dépenses donne un montant « restant à votre charge », jamais un versement négatif.

## À brancher

| Élément | Où |
| --- | --- |
| Lien du Google Sheet et compte Google | `Config` > `url_google_sheet`, nœuds *Lire les réservations* et *Lire les dépenses* |
| Propriétaire, e-mail et taux de commission de chaque logement | `Config` > `proprietaires` |
| Copie, signature | `Config` > `copie_a`, `signature` |
| Compte SMTP | nœud *Envoyer le relevé au propriétaire* |

## Mode test

À `true`, les relevés s'arrêtent sur *Aperçu sans envoi* : relisez-les avant le premier envoi réel.

## Limites

- Les frais de ménage payés par les voyageurs ne figurent pas au relevé : le modèle suppose qu'ils reviennent à la conciergerie, qui paie les ménages. Si vos contrats prévoient autre chose, adaptez le nœud *Calculer les relevés*.
- Ce n'est pas un document comptable : il ne remplace ni la facture de commission ni le reporting fiscal du propriétaire.

## Testé

Sur n8n 2.50 avec [`reservations.csv`](../donnees-fictives/reservations.csv) et [`depenses.csv`](../donnees-fictives/depenses.csv) pour février 2027 : trois relevés vérifiés au centime, dont un séjour coupé entre février et mars, un séjour coupé entre janvier et février, et un logement sans location dont les dépenses restent à la charge du propriétaire. Le test vérifie aussi que l'onglet des dépenses n'est lu qu'une fois.

# Conciergerie de location courte durée

Cinq automatisations pour une conciergerie qui gère des logements sur Airbnb, Booking et en direct, plus un workflow d'alerte en cas d'échec.

| Workflow | Quand | Ce qu'il fait |
| --- | --- | --- |
| [Planning des ménages](fiches/01-planning-des-menages.md) | chaque matin | envoie les ménages de la semaine à l'équipe et signale les rotations du jour même |
| [Message d'arrivée](fiches/02-message-d-arrivee.md) | chaque jour | envoie à chaque voyageur ses informations d'accès deux jours avant son arrivée, en français ou en anglais |
| [Taxe de séjour](fiches/03-taxe-de-sejour.md) | le 2 du mois | calcule la taxe à reverser, logement par logement, et joint le détail en CSV |
| [Relevé des propriétaires](fiches/04-releve-proprietaires.md) | le 3 du mois | envoie à chaque propriétaire son relevé : loyers, commissions, dépenses, montant versé |
| [Alerte double réservation](fiches/05-alerte-double-reservation.md) | toutes les 2 heures | prévient l'équipe quand deux plateformes ont vendu les mêmes nuits |
| Alerte en cas d'échec | à chaque erreur | envoie l'étape et le lien de l'exécution en échec à l'administrateur |

## Les sources de données

- **Calendriers iCal** (planning des ménages, double réservation) : le lien d'export que donne chaque plateforme pour chaque logement. Aucun compte à connecter.
- **Google Sheet** (message d'arrivée, taxe de séjour, relevés) : le tableau de suivi de la conciergerie, ou l'export de son outil de gestion.

### Le Google Sheet

Onglet **Réservations**, une ligne par réservation :

| Colonne | Exemple | Utilisée par |
| --- | --- | --- |
| `reference` | HM4X2K9 | tous, et comme clé pour noter l'envoi du message |
| `logement` | Studio Vieux-Port | tous ; même nom que dans `Config` |
| `plateforme` | Airbnb, Booking, Direct... | taxe, relevés |
| `voyageur` | Claire Martin | message |
| `email` | claire.martin@example.com | message |
| `langue` | fr, en | message |
| `arrivee`, `depart` | 2027-03-17 ou 17/03/2027 | tous |
| `adultes`, `enfants` | 2, 0 | taxe |
| `montant_hebergement` | 330 ou 330,00 (hors ménage et taxes) | taxe, relevés |
| `frais_menage` | 40 | informatif |
| `commission_plateforme` | 49,50 | relevés |
| `statut` | confirmée, annulée | tous ; les annulations sont ignorées |
| `message_arrivee_envoye` | vide, rempli par le workflow | message |

Onglet **Dépenses** : `date`, `logement`, `libelle`, `montant`.

Les fichiers de [`donnees-fictives`](donnees-fictives) suivent exactement ce modèle : importez-les dans un Google Sheet pour essayer.

## Mise en route

1. Importez le JSON du workflow dans n8n (*Workflows > Import from File*).
2. Créez les credentials demandés : SMTP pour les envois, Google Sheets pour les workflows qui lisent le tableau.
3. Remplissez le nœud **Config**. C'est le seul nœud à modifier.
4. Lancez le workflow à la main avec `mode_test` à `true` et relisez l'aperçu.
5. Passez `mode_test` à `false`, choisissez **Conciergerie – Alerte en cas d'échec** comme *Error workflow* dans les réglages, puis activez.

Chaque workflow est autonome : on peut n'importer que celui dont on a besoin. C'est pour cela que la lecture des calendriers iCal est écrite dans deux workflows au lieu d'un sous-workflow partagé.

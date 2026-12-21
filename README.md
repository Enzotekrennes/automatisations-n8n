# Automatisations n8n

Des workflows n8n prêts à importer pour les tâches répétitives de petites entreprises, classés par secteur. Chacun est testé sur une instance n8n locale avec des données fictives, et documenté dans une fiche : le problème, ce que fait le workflow, ce qu'il faut brancher, ses limites.

| Secteur | Workflows |
| --- | --- |
| [Conciergerie de location courte durée](conciergerie) | planning des ménages, message d'arrivée, taxe de séjour, relevé des propriétaires, alerte double réservation |

## Principes communs

- **Un seul nœud à modifier.** Tout ce qui change d'un client à l'autre (adresses, tarifs, liens, textes) est regroupé dans le nœud `Config`.
- **Mode test.** À l'import, `mode_test` est à `true` : le workflow fait tous ses calculs et s'arrête sur un aperçu, sans rien envoyer ni écrire.
- **Pas d'envoi en double.** Ce qui a déjà été envoyé est noté (colonne du tableau, mémoire du workflow) et n'est pas renvoyé.
- **Les erreurs se voient.** Une donnée invalide ou un service injoignable est signalé dans l'e-mail ou à l'équipe, au lieu d'arrêter le workflow ou de passer inaperçu. Les appels externes sont tentés trois fois avant d'abandonner, et un workflow d'erreur prévient l'administrateur.
- **Données personnelles.** Les workflows qui manipulent des données de voyageurs ou de propriétaires ne conservent pas leurs exécutions réussies.
- **Aucun secret dans les exports.** Les credentials ne figurent jamais dans les fichiers JSON ; les liens et codes à remplacer sont marqués `A_REMPLACER`.

## Tests

[`tests/lancer-tests.mjs`](tests/lancer-tests.mjs) lance chaque workflow sur un n8n jetable :

- les calendriers iCal fictifs sont servis par un petit serveur HTTP local ;
- les nœuds Google Sheets sont remplacés par les lignes des CSV fictifs ;
- les e-mails partent vers un serveur SMTP local qui les garde pour vérification.

Le script vérifie ensuite les résultats au centime et à la date près. Chaque scénario a son propre dossier n8n, rien ne touche une instance existante.

```sh
npm install --prefix ~/n8n-tests n8n
N8N_BIN=~/n8n-tests/node_modules/n8n/bin/n8n node tests/lancer-tests.mjs
```

Sans `N8N_BIN`, le script utilise la commande `n8n` du PATH. Un argument filtre les scénarios par nom de fichier, par exemple `node tests/lancer-tests.mjs 03`.

Testé avec n8n 2.50 et Node.js 24.

## Licence

[MIT](LICENSE)

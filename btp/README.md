# BTP second œuvre

Cinq automatisations pour une entreprise du second œuvre (plomberie, électricité, peinture, menuiserie...) qui suit ses devis, factures, interventions et chantiers dans un Google Sheet. Elles visent l'administratif qui se fait le soir après les chantiers : relancer, rappeler, réclamer.

| Workflow | Quand | Ce qu'il fait |
| --- | --- | --- |
| [Relance des devis](fiches/01-relance-des-devis.md) | chaque jour | relance les devis sans réponse à 7 et 14 jours, puis transmet à l'équipe ceux qui ont expiré |
| [Relance des factures impayées](fiches/02-relance-des-factures-impayees.md) | chaque jour | relance après l'échéance, calcule pénalités et indemnité de 40 €, et transmet les impayés à 30 jours pour une mise en demeure |
| [Rappel d'intervention](fiches/03-rappel-d-intervention.md) | chaque jour ouvré | rappelle son rendez-vous à chaque client et envoie sa feuille de route à chaque technicien |
| [Documents des sous-traitants](fiches/04-documents-des-sous-traitants.md) | chaque lundi | réclame les attestations de vigilance, assurances et Kbis qui arrivent à échéance |
| [Libération des retenues de garantie](fiches/05-liberation-des-retenues-de-garantie.md) | chaque lundi | demande au client de libérer la retenue de 5 % un an après la réception |

Le workflow d'alerte en cas d'échec du dossier [conciergerie](../conciergerie/workflows/00-alerte-en-cas-d-echec.json) sert aussi ici : il ne dépend d'aucun secteur.

## Le Google Sheet

Un onglet par workflow. Les dates s'écrivent 2027-03-17 ou 17/03/2027, les montants 1 234,50 ou 1234.5. Les colonnes de suivi (dates d'envoi) sont remplies par les workflows ; une cellule vide ou « non » veut dire « pas encore ».

| Onglet | Colonnes |
| --- | --- |
| **Devis** | `id_devis`, `client`, `email`, `objet`, `montant_ht`, `date_envoi`, `validite_jours`, `statut` (envoyé, accepté, refusé, expiré), `suivi_par` ; suivi : `relance_1`, `relance_2` |
| **Factures** | `id_facture`, `client`, `email`, `type_client` (professionnel ou particulier), `objet`, `montant_ttc`, `montant_regle`, `date_facture`, `date_echeance`, `statut` (payée) ; suivi : `relance_1`, `relance_2`, `transmis_contentieux` |
| **Interventions** | `id_intervention`, `date`, `creneau` (8 h - 10 h), `client`, `email`, `telephone`, `adresse`, `nature`, `technicien`, `email_technicien`, `statut` (annulée) ; suivi : `rappel_envoye` |
| **Documents** | `id_document`, `titulaire`, `email` (vide pour les documents de l'entreprise), `type_document`, `date_emission`, `date_expiration` ; suivi : `derniere_demande` |
| **Chantiers** | `id_chantier`, `client`, `email`, `chantier`, `montant_travaux_ttc`, `retenue_pct`, `date_reception`, `reserves_levees`, `retenue_liberee` ; suivi : `demande_liberation` |

Les fichiers de [`donnees-fictives`](donnees-fictives) suivent exactement ce modèle.

## Mise en route

Comme pour les autres secteurs : importer le JSON, créer les credentials Google Sheets et SMTP, remplir le nœud **Config** (nom de l'entreprise, téléphone, IBAN, adresses de l'équipe), lancer à la main avec `mode_test` à `true`, relire l'aperçu, puis passer `mode_test` à `false` et activer.

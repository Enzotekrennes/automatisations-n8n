# Organisme de formation

Cinq automatisations pour un organisme de formation qui suit ses sessions et ses stagiaires dans un Google Sheet. Elles couvrent les envois que Qualiopi demande de prouver : convocation, positionnement, appréciation des stagiaires, assiduité.

| Workflow | Quand | Ce qu'il fait |
| --- | --- | --- |
| [Convocations et rappels](fiches/01-convocations-et-rappels.md) | chaque jour | convoque chaque stagiaire une semaine avant et lui envoie un rappel la veille |
| [Relance des dossiers incomplets](fiches/02-relance-dossiers-incomplets.md) | chaque jour | relance l'entreprise ou le stagiaire pour la convention et le questionnaire de positionnement, et alerte l'équipe avant le début |
| [Questionnaires de satisfaction](fiches/03-questionnaires-de-satisfaction.md) | chaque jour | envoie le questionnaire à chaud en fin de session et le questionnaire à froid 60 jours après |
| [Remplissage des sessions](fiches/04-remplissage-des-sessions.md) | chaque lundi | fait le point sur les inscrits et signale les sessions à maintenir ou reporter |
| [Attestations d'assiduité](fiches/05-attestations-d-assiduite.md) | chaque soir | calcule les heures suivies d'après l'émargement et envoie l'attestation, entreprise en copie |

Le workflow d'alerte en cas d'échec du dossier [conciergerie](../conciergerie/workflows/00-alerte-en-cas-d-echec.json) sert aussi ici : il ne dépend d'aucun secteur.

## Le Google Sheet

Onglet **Sessions**, une ligne par session :

| Colonne | Exemple |
| --- | --- |
| `id_session` | S01 |
| `formation` | Excel perfectionnement |
| `date_debut`, `date_fin` | 2027-03-22 ou 22/03/2027 |
| `horaires` | 9 h - 12 h 30 et 13 h 30 - 17 h |
| `lieu`, `lien_visio` | adresse de la salle, ou « À distance » et le lien |
| `formateur` | Julie Formatrice |
| `places_min`, `places_max` | 4, 10 |
| `heures_par_demi_journee` | 3,5 |
| `statut` | confirmée, annulée |

Onglet **Inscriptions**, une ligne par stagiaire et par session :

| Colonne | Rôle |
| --- | --- |
| `id_inscription`, `id_session` | identifiants ; `id_inscription` sert de clé pour écrire dans le tableau |
| `stagiaire`, `email` | destinataire des convocations, questionnaires et attestations |
| `entreprise`, `email_entreprise` | destinataire de la convention, en copie de l'attestation ; vide en financement personnel |
| `financement` | OPCO, CPF, entreprise... (informatif) |
| `statut` | confirmée, annulée |
| `convention_signee`, `test_positionnement` | pièces surveillées par la relance : vide ou « non » = manquante |
| `convocation_envoyee`, `rappel_envoye`, `derniere_relance`, `satisfaction_chaud_envoye`, `satisfaction_froid_envoye`, `attestation_envoyee` | remplies par les workflows : date et heure d'envoi |

Onglet **Émargement**, une ligne par stagiaire et par demi-journée : `id_inscription`, `date`, `demi_journee`, `present` (oui ou non).

Les fichiers de [`donnees-fictives`](donnees-fictives) suivent exactement ce modèle.

## Mise en route

Comme pour les autres secteurs : importer le JSON, créer les credentials Google Sheets et SMTP, remplir le nœud **Config**, lancer à la main avec `mode_test` à `true`, relire l'aperçu, puis passer `mode_test` à `false` et activer.

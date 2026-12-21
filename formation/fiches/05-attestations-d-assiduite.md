# Attestations d'assiduité

**Fichier :** [`05-attestations-d-assiduite.json`](../workflows/05-attestations-d-assiduite.json)
**Déclenchement :** chaque soir à 18 h

## Le problème

Après chaque session, il faut une attestation d'assiduité par stagiaire, avec les heures réellement suivies : l'entreprise et le financeur (OPCO, CPF) la demandent pour la prise en charge. Les heures se recomptent à la main à partir des feuilles d'émargement, et une absence oubliée est un écart de facturation.

## Ce que fait le workflow

1. Repère les sessions terminées depuis moins de `rattrapage_jours` jours (30 par défaut).
2. Compte, pour chaque stagiaire, les demi-journées signées dans l'onglet **Émargement** et calcule les heures réalisées, les heures prévues et le taux d'assiduité.
3. Envoie l'attestation au stagiaire, avec son entreprise en copie, et note l'envoi dans le tableau.
4. Bloque l'attestation tant qu'une demi-journée n'est pas renseignée, et le signale à l'équipe : une feuille d'émargement incomplète ne doit pas produire une attestation fausse.
5. Atteste une assiduité partielle telle quelle, et la signale aussi à l'équipe : la prise en charge par le financeur risque d'être réduite.

## À brancher

| Élément | Où |
| --- | --- |
| Nom, adresse et numéro de déclaration d'activité de l'organisme, signataire | `Config` > `organisme`, `adresse_organisme`, `numero_declaration`, `responsable`, `fonction` |
| Texte de l'attestation (balises `{stagiaire}`, `{entreprise}`, `{formation}`, `{date_debut}`, `{date_fin}`, `{lieu}`, `{heures_realisees}`, `{heures_prevues}`, `{taux_assiduite}`, `{date_attestation}` et les champs de l'organisme) | `Config` > `modele_attestation` |
| Durée d'une demi-journée (si la colonne de la session est vide), seuil d'alerte | `Config` > `heures_par_demi_journee`, `seuil_assiduite_pct` |
| Lien du Google Sheet, compte Google, compte SMTP | `Config`, nœuds Google Sheets et e-mail |

Le modèle fourni est un exemple : faites-le valider, et ajoutez les mentions demandées par vos financeurs.

## Mode test

À `true`, les attestations s'arrêtent sur *Aperçu sans envoi* et les points à vérifier sur *Aperçu des signalements*.

## Limites

- L'attestation part dans le corps de l'e-mail, sans PDF signé. Pour un PDF, ajoutez une étape de génération (Gotenberg, PDFMonkey, Google Docs) avant l'envoi.
- Le workflow lit l'émargement saisi dans le tableau ; il ne remplace pas un outil d'émargement électronique.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : une attestation à 14 h sur 14 h, une à 10,5 h sur 14 h signalée à l'équipe, une feuille d'émargement incomplète bloquée, une attestation déjà envoyée ignorée. Un second test envoie réellement les attestations et vérifie que l'entreprise est en copie.

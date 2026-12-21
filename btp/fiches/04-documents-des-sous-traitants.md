# Documents des sous-traitants à renouveler

**Fichier :** [`04-documents-des-sous-traitants.json`](../workflows/04-documents-des-sous-traitants.json)
**Déclenchement :** chaque lundi à 8 h

## Le problème

Pour tout contrat de sous-traitance d'au moins 5 000 € HT, l'entreprise doit obtenir l'attestation de vigilance URSSAF de son sous-traitant à la signature, puis tous les six mois jusqu'à la fin du contrat. Sans elle, elle peut être tenue solidairement des cotisations impayées du sous-traitant. S'y ajoutent les attestations d'assurance décennale, demandées par les maîtres d'ouvrage, et les documents de l'entreprise elle-même.

## Ce que fait le workflow

1. Lit l'onglet **Documents**. Sans `date_expiration`, la déduit de `date_emission` et de `validite_mois_par_type` : six mois pour l'attestation de vigilance, trois mois pour un extrait Kbis.
2. Pour chaque document expiré ou qui expire dans les `preavis_jours` jours (30 par défaut), demande le document à jour au sous-traitant, au plus une fois tous les `intervalle_demande_jours` jours.
3. Envoie à l'équipe le point de la semaine : documents expirés, à renouveler (y compris ceux de l'entreprise, qui n'ont pas d'e-mail et ne sont pas demandés), et points à vérifier (date manquante, adresse invalide).

## À brancher

| Élément | Où |
| --- | --- |
| Préavis, intervalle entre deux demandes | `Config` > `preavis_jours`, `intervalle_demande_jours` |
| Durée de validité des documents sans date d'expiration | `Config` > `validite_mois_par_type` |
| Texte de la demande (balises `{document}`, `{echeance}`, `{titulaire}`, `{entreprise}`) | `Config` > `sujet_demande`, `message_demande` |
| Lien du Google Sheet, compte Google, compte SMTP | `Config`, nœuds Google Sheets et e-mail |

## Mode test

À `true`, les demandes s'arrêtent sur *Aperçu sans envoi* et le point sur *Aperçu du point hebdomadaire*.

## Limites

- Le workflow ne vérifie pas l'authenticité de l'attestation : elle se contrôle sur le site de l'URSSAF avec le code de sécurité imprimé dessus.
- Le nouveau document doit être reporté dans le tableau (nouvelles dates) pour arrêter les demandes.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : trois demandes (une attestation de vigilance dont l'échéance est calculée depuis la date d'émission, une attestation expirée, un Kbis qui expire dans 26 jours), une demande retenue parce que la précédente date de trois jours, un point avec un document expiré et cinq à renouveler dont l'assurance de l'entreprise, une adresse invalide et une date manquante signalées.

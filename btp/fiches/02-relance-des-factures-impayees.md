# Relance des factures impayées

**Fichier :** [`02-relance-des-factures-impayees.json`](../workflows/02-relance-des-factures-impayees.json)
**Déclenchement :** chaque jour à 9 h

## Le problème

Dans le bâtiment, les retards de paiement pèsent sur la trésorerie, et les relances passent après les chantiers. Les pénalités de retard et l'indemnité forfaitaire de 40 € sont dues par les clients professionnels, mais rarement réclamées faute de calcul.

## Ce que fait le workflow

1. Lit l'onglet **Factures** et calcule le reste dû (`montant_ttc` moins `montant_regle`) ; une facture soldée ou au statut « payée » est ignorée.
2. Envoie une **relance 1** courtoise `jours_relance_1` jours après l'échéance (3 par défaut), avec l'IBAN.
3. Envoie une **relance 2** à `jours_relance_2` jours (15). Pour un client professionnel, elle mentionne les pénalités courues (reste dû × taux annuel × jours de retard / 365) et l'indemnité forfaitaire de 40 €. Rien de tel pour un particulier.
4. À `jours_contentieux` jours (30), transmet la facture une fois à l'équipe avec le total à réclamer, pour un appel puis une mise en demeure.
5. Une adresse invalide part en signalement avec le montant dû.

## À brancher

| Élément | Où |
| --- | --- |
| Délais | `Config` > `jours_relance_1`, `jours_relance_2`, `jours_contentieux` |
| Taux des pénalités de vos conditions générales, indemnité | `Config` > `taux_penalites_annuel_pct`, `indemnite_forfaitaire` |
| Textes (balises `{numero}`, `{objet}`, `{date_echeance}`, `{reste_du}`, `{jours_retard}`, `{mention_penalites}`, `{iban}`...) | `Config` > `sujet_relance_1`, `message_relance_1`, `sujet_relance_2`, `message_relance_2` |
| Nom, téléphone, IBAN, adresse de l'équipe | `Config` > `entreprise`, `telephone`, `iban`, `equipe` |
| Lien du Google Sheet, compte Google, compte SMTP | `Config`, nœuds Google Sheets et e-mail |

Le taux de `Config` est un exemple : il doit reprendre celui de vos conditions générales, au moins trois fois le taux d'intérêt légal.

## Mode test

À `true`, relances et transmissions s'arrêtent sur *Aperçu sans envoi*, les signalements sur *Aperçu des signalements*.

## Limites

- Les paiements doivent être reportés dans le tableau (`montant_regle` ou `statut`), sinon le client payé est relancé. Brancher la lecture du relevé bancaire ou de l'outil de facturation supprime ce risque.
- La mise en demeure reste à envoyer par lettre recommandée : le workflow prépare les montants, il n'envoie pas de courrier.

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : une relance 1, deux relances 2 (un particulier sans pénalités, un professionnel avec 8,88 € de pénalités et l'indemnité), une facture partiellement réglée transmise à 33 jours avec 3 200 € dus, 34,72 € de pénalités et 3 274,72 € à réclamer, une adresse invalide signalée ; les factures payées, soldées ou pas encore en retard ne sont pas relancées.

# Libération des retenues de garantie

**Fichier :** [`05-liberation-des-retenues-de-garantie.json`](../workflows/05-liberation-des-retenues-de-garantie.json)
**Déclenchement :** chaque lundi à 8 h 30

## Le problème

Sur un marché de travaux, le client peut retenir jusqu'à 5 % du montant pendant un an après la réception. D'après la loi n° 71-584 du 16 juillet 1971, cette retenue doit être libérée au bout d'un an, sauf opposition motivée notifiée par le client. En pratique, personne ne la réclame et l'argent reste chez le client.

## Ce que fait le workflow

1. Lit l'onglet **Chantiers** et retient ceux dont la réception date d'un an ou plus, avec une retenue (`retenue_pct` supérieur à 0) pas encore libérée.
2. Si les réserves sont levées, envoie au client la demande de libération avec le montant calculé et l'IBAN. La date de la demande est notée dans le tableau.
3. Signale à l'équipe, chaque lundi jusqu'à ce que `retenue_liberee` soit coché : les réserves non levées (motif habituel d'opposition), les adresses invalides et les demandes restées sans effet après `relance_apres_jours` jours (30 par défaut), à relancer par lettre recommandée.

Un chantier couvert par une caution bancaire a `retenue_pct` à 0 et est ignoré.

## À brancher

| Élément | Où |
| --- | --- |
| Délai avant relance | `Config` > `relance_apres_jours` |
| Texte de la demande (balises `{chantier}`, `{date_reception}`, `{date_echeance}`, `{taux}`, `{montant_retenue}`, `{iban}`, `{entreprise}`) | `Config` > `sujet_demande`, `message_demande` |
| Nom, IBAN, adresse de l'équipe | `Config` > `entreprise`, `iban`, `equipe` |
| Lien du Google Sheet, compte Google, compte SMTP | `Config`, nœuds Google Sheets et e-mail |

## Mode test

À `true`, les demandes s'arrêtent sur *Aperçu sans envoi* et les signalements sur *Aperçu des signalements*.

## Limites

- Un e-mail n'a pas la valeur d'une lettre recommandée : il ouvre la discussion, la relance formelle reste à faire par courrier.
- Le texte de la demande est un modèle à faire relire selon vos marchés (marchés publics, sous-traitance).

## Testé

Sur n8n 2.50 avec les [données fictives](../donnees-fictives) au 15 mars 2027 : une demande de 1 200 € (5 % de 24 000 €) pour un chantier réceptionné le 10 mars 2026, un chantier aux réserves non levées et une demande sans réponse depuis 42 jours signalés ; les retenues libérées, trop récentes, couvertes par caution ou demandées depuis moins de 30 jours ne sont pas touchées. Envoi réel vers un serveur SMTP local : la demande au client et le signalement à l'équipe arrivent.

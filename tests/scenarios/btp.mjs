// Scenarios of the building-trades workflows, run on Monday 15 March 2027.
import { strict as assert } from 'node:assert';
import { courriels, sortie } from '../outils.mjs';

export const secteur = 'btp';

const paires = (elements, cle, champ) => elements.map((e) => [e[cle], e[champ]]);

export const scenarios = [
  {
    nom: 'Relance des devis',
    fichier: '01-relance-des-devis',
    id: 'testb01devisrela',
    feuilles: { 'Lire les devis': 'devis.csv' },
    verifier(rd) {
      const envois = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(paires(envois, 'id_devis', 'type'), [['D01', 'relance_1'], ['D02', 'relance_2'], ['D04', 'expiration'], ['D07', 'relance_1']]);
      assert.equal(envois[0].sujet, 'Votre devis D01 : Rénovation de la salle de bain');
      assert.match(envois[0].texte, /\(8\s450,00\s€ HT\), envoyé le lundi 8 mars 2027/);
      assert.equal(envois[1].relance_1, '2027-03-08 10:00', 'la relance 2 ne doit pas toucher à la date de la relance 1');
      assert.equal(envois[2].email, 'bureau@example.com');
      assert.equal(envois[2].statut, 'expiré');
      assert.match(envois[2].texte, /malgré 2 relance\(s\)/);
      const [groupe] = sortie(rd, 'Aperçu des signalements');
      assert.deepEqual(paires(groupe.signalements, 'id_devis', 'anomalie'), [['D06', 'adresse e-mail invalide, relance 1 à faire par téléphone']]);
    },
  },
  {
    nom: 'Relance des factures impayées',
    fichier: '02-relance-des-factures-impayees',
    id: 'testb02factureim',
    feuilles: { 'Lire les factures': 'factures.csv' },
    verifier(rd) {
      const envois = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(paires(envois, 'id_facture', 'type'), [['F01', 'relance_1'], ['F02', 'relance_2'], ['F03', 'contentieux'], ['F09', 'relance_2']]);
      assert.match(envois[0].texte, /Reste dû : 2\s400,00\s€/);
      assert.doesNotMatch(envois[1].texte, /pénalités|indemnité/, 'pas de pénalités affichées à un particulier');
      assert.doesNotMatch(envois[1].texte, /\n{3}/);
      const contentieux = envois[2];
      assert.deepEqual([contentieux.reste_du, contentieux.jours_retard, contentieux.penalites, contentieux.indemnite, contentieux.total_reclame], [3200, 33, 34.72, 40, 3274.72]);
      assert.match(contentieux.texte, /Total à réclamer : 3\s274,72\s€/);
      assert.equal(contentieux.email, 'bureau@example.com');
      assert.match(envois[3].texte, /pénalités de retard au taux annuel de 12 % courent depuis l'échéance \(8,88\s€ à ce jour\), ainsi que l'indemnité forfaitaire pour frais de recouvrement de 40,00\s€/);
      const [groupe] = sortie(rd, 'Aperçu des signalements');
      assert.deepEqual(groupe.signalements.map((s) => s.id_facture), ['F06']);
      assert.match(groupe.signalements[0].anomalie, /relance 1 à faire par téléphone \(1\s320,00\s€ dus\)/);
    },
  },
  {
    nom: 'Rappel d\'intervention, un lundi',
    fichier: '03-rappel-d-intervention',
    id: 'testb03rappellun',
    feuilles: { 'Lire les interventions': 'interventions.csv' },
    verifier(rd) {
      const rappels = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(rappels.map((r) => r.id_intervention), ['T01', 'T02']);
      assert.match(rappels[0].texte, /mardi 16 mars 2027, créneau 8 h - 10 h, au 12 rue des Lilas, 69003 Lyon/);
      const autres = sortie(rd, 'Aperçu des feuilles de route');
      assert.deepEqual(autres.map((a) => [a.type, a.technicien ?? a.email, a.interventions ?? a.anomalies.length]), [
        ['feuille_de_route', 'Karim', ['T01', 'T04', 'T02']],
        ['feuille_de_route', 'Paul', ['T05']],
        ['synthese', 'planning@example.com', 1],
      ]);
      assert.match(autres[2].anomalies[0], /^T04 .*prévenir au 06 00 00 00 04$/);
    },
  },
  {
    nom: 'Rappel d\'intervention, un vendredi',
    fichier: '03-rappel-d-intervention',
    id: 'testb03rappelven',
    config: { date_reference: '2027-03-19' },
    feuilles: { 'Lire les interventions': 'interventions.csv' },
    verifier(rd) {
      assert.deepEqual(sortie(rd, 'Aperçu sans envoi').map((r) => r.id_intervention), ['T08', 'T07']);
      assert.deepEqual(sortie(rd, 'Aperçu des feuilles de route').map((a) => [a.technicien, a.interventions]), [['Paul', ['T08']], ['Nadia', ['T07']]]);
    },
  },
  {
    nom: 'Rappel d\'intervention, envoi réel vers un SMTP local',
    fichier: '03-rappel-d-intervention',
    id: 'testb03rappelsmt',
    config: { mode_test: false },
    feuilles: { 'Lire les interventions': 'interventions.csv' },
    neutraliser: ['Noter l\'envoi dans le tableau'],
    smtp: true,
    verifier(rd) {
      assert.equal(sortie(rd, 'Envoyer le rappel au client').length, 2);
      assert.equal(sortie(rd, 'Envoyer la feuille de route').length, 3);
      const feuille = courriels.find((c) => /^To: karim@example\.com/m.test(c));
      assert.ok(feuille, 'la feuille de route doit arriver au serveur SMTP');
      assert.match(feuille, /text\/html/);
      assert.ok(courriels.some((c) => /^To: planning@example\.com/m.test(c)), 'la synthèse doit arriver au planning');
    },
  },
  {
    nom: 'Documents des sous-traitants',
    fichier: '04-documents-des-sous-traitants',
    id: 'testb04documents',
    feuilles: { 'Lire les documents': 'documents.csv' },
    verifier(rd) {
      const demandes = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(paires(demandes, 'id_document', 'email'), [
        ['DOC01', 'contact@electricite.example.com'], ['DOC03', 'contact@platrerie.example.com'], ['DOC07', 'contact@menuiserie.example.com'],
      ]);
      assert.match(demandes[0].texte, /attestation de vigilance URSSAF expire le samedi 20 mars 2027/);
      assert.match(demandes[1].texte, /a expiré le lundi 1 mars 2027/);
      assert.match(demandes[2].texte, /extrait Kbis expire le samedi 10 avril 2027/);
      const [point] = sortie(rd, 'Aperçu du point hebdomadaire');
      assert.equal(point.sujet, 'Documents des sous-traitants : 1 expiré(s), 5 à renouveler');
      assert.deepEqual(point.anomalies.map((a) => a.match(/\((DOC\d+)\)/)[1]), ['DOC06', 'DOC08']);
      assert.ok(point.bientot.some((b) => b.includes('Notre entreprise')), 'les documents de l\'entreprise sont listés');
    },
  },
  {
    nom: 'Libération des retenues de garantie',
    fichier: '05-liberation-des-retenues-de-garantie',
    id: 'testb05retenuesg',
    feuilles: { 'Lire les chantiers': 'chantiers.csv' },
    verifier(rd) {
      const demandes = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(paires(demandes, 'id_chantier', 'montant_retenue'), [['C01', 1200]]);
      assert.match(demandes[0].texte, /de 5 %, soit 1\s200,00\s€/);
      assert.match(demandes[0].texte, /a expiré le mercredi 10 mars 2027/);
      const [groupe] = sortie(rd, 'Aperçu des signalements');
      assert.deepEqual(groupe.signalements.map((s) => s.id_chantier), ['C03', 'C04']);
      assert.match(groupe.signalements[1].motif, /il y a 42 jours/);
    },
  },
  {
    nom: 'Libération des retenues de garantie, signalement réel à l\'équipe',
    fichier: '05-liberation-des-retenues-de-garantie',
    id: 'testb05retenusmt',
    config: { mode_test: false },
    feuilles: { 'Lire les chantiers': 'chantiers.csv' },
    neutraliser: ['Noter l\'envoi dans le tableau'],
    smtp: true,
    verifier(rd) {
      assert.equal(sortie(rd, 'Envoyer').length, 1);
      assert.ok(courriels.some((c) => /^To: gestion@tilleuls\.example\.com/m.test(c)), 'la demande doit arriver au client');
      const message = courriels.find((c) => /^To: bureau@example\.com/m.test(c));
      assert.ok(message, 'le signalement doit arriver au serveur SMTP');
      assert.match(message.replace(/=\r?\n/g, ''), /C04 \(Garage Fictif, Extension de l'atelier, 2=E2=80=AF100,00=C2=A0=E2=82=AC\) : lib=C3=A9ration demand=C3=A9e il y a 42 jours/);
    },
  },
];

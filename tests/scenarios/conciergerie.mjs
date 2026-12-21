// Scenarios of the short-term rental concierge workflows, run on 15 March 2027 and February 2027.
import { strict as assert } from 'node:assert';
import { courriels, sortie } from '../outils.mjs';

export const secteur = 'conciergerie';

export const scenarios = [
  {
    nom: 'Planning des ménages',
    fichier: '01-planning-des-menages',
    id: 'test01planningmn',
    verifier(rd) {
      const [resultat] = sortie(rd, 'Calculer le planning des ménages');
      assert.deepEqual(resultat.menages, [
        { date: '2027-03-15', logement: 'Studio Vieux-Port', prochaine_arrivee: '2027-03-15', rotation_meme_jour: true },
        { date: '2027-03-17', logement: 'T2 Canebière', prochaine_arrivee: '2027-03-25', rotation_meme_jour: false },
        { date: '2027-03-18', logement: 'Studio Vieux-Port', prochaine_arrivee: '2027-03-20', rotation_meme_jour: false },
        { date: '2027-03-19', logement: 'Studio Vieux-Port', prochaine_arrivee: '2027-03-20', rotation_meme_jour: false },
      ]);
      assert.deepEqual(resultat.erreurs, ['Loft Panier (Airbnb) : calendrier injoignable ou invalide']);
      assert.match(resultat.texte, /ROTATION/);
      assert.equal(sortie(rd, 'Aperçu sans envoi').length, 1, 'le mode test doit s\'arrêter sur l\'aperçu');
      assert.equal(rd['Envoyer le planning à l\'équipe'], undefined, 'le mode test ne doit rien envoyer');
    },
  },
  {
    nom: 'Planning des ménages, envoi réel vers un SMTP local',
    fichier: '01-planning-des-menages',
    id: 'test01planningsm',
    config: { mode_test: false },
    smtp: true,
    importerAussi: ['00-alerte-en-cas-d-echec'],
    verifier(rd) {
      assert.equal(sortie(rd, 'Envoyer le planning à l\'équipe').length, 1);
      const message = courriels.find((c) => c.includes('equipe-menage@example.com'));
      assert.ok(message, 'le planning doit arriver au serveur SMTP');
      assert.match(message, /Subject: =\?UTF-8\?|Subject: Planning des m/);
    },
  },
  {
    nom: 'Message d\'arrivée',
    fichier: '02-message-d-arrivee',
    id: 'test02arriveemsg',
    feuilles: { 'Lire les réservations': 'reservations.csv' },
    verifier(rd) {
      const messages = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(messages.map((m) => [m.reference, m.langue]), [['HMFICTIF3', 'fr'], ['BKFICTIF4', 'en']]);
      assert.match(messages[0].texte, /^Bonjour Claire Martin,/);
      assert.match(messages[0].sujet, /mercredi 17 mars/);
      assert.match(messages[1].texte, /^Hello John Smith,/);
      assert.match(messages[1].texte, /Wednesday 17 March/);
      const [anomalies] = sortie(rd, 'Aperçu des anomalies');
      assert.deepEqual(anomalies.anomalies.map((a) => [a.reference, a.anomalie]), [['DIRFICTIF6', 'adresse e-mail invalide']]);
      assert.equal(rd['Envoyer le message au voyageur'], undefined);
    },
  },
  {
    nom: 'Taxe de séjour',
    fichier: '03-taxe-de-sejour',
    id: 'test03taxesejour',
    feuilles: { 'Lire les réservations': 'reservations.csv' },
    verifier(rd) {
      const lignes = sortie(rd, 'Calculer la taxe par réservation');
      assert.deepEqual(lignes.map((l) => [l.reference, l.nuits_du_mois, l.taxe, l.collectee_par]), [
        ['HMFICTIF1', 2, 11, 'plateforme'],
        ['BKFICTIF2', 4, 14.3, 'conciergerie'],
        ['DIRFICTIF9', 9, 44.55, 'conciergerie'],
      ]);
      const [recap] = sortie(rd, 'Aperçu sans envoi');
      assert.equal(recap.a_reverser, 58.85);
      assert.equal(recap.collectee_par_plateformes, 11);
      assert.deepEqual(recap.par_logement, { 'Studio Vieux-Port': 14.3, 'T2 Canebière': 44.55 });
      const fichier = rd['Rédiger le récapitulatif'][0].data.main[0][0].binary.data;
      assert.equal(fichier.fileName, 'taxe-de-sejour-2027-02.csv');
    },
  },
  {
    nom: 'Taxe de séjour, envoi réel avec le CSV en pièce jointe',
    fichier: '03-taxe-de-sejour',
    id: 'test03taxesmtp01',
    config: { mode_test: false },
    feuilles: { 'Lire les réservations': 'reservations.csv' },
    smtp: true,
    verifier(rd) {
      assert.equal(sortie(rd, 'Envoyer le récapitulatif').length, 1);
      const message = courriels.find((c) => c.includes('gestion@example.com'));
      assert.ok(message, 'le récapitulatif doit arriver au serveur SMTP');
      assert.match(message, /Content-Disposition: attachment;\s*filename=taxe-de-sejour-2027-02\.csv/);
    },
  },
  {
    nom: 'Relevé des propriétaires',
    fichier: '04-releve-proprietaires',
    id: 'test04releveprop',
    feuilles: { 'Lire les réservations': 'reservations.csv', 'Lire les dépenses': 'depenses.csv' },
    verifier(rd) {
      const releves = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(
        releves.map((r) => [r.logement, r.nuits, r.loyers, r.commissions_plateformes, r.commission_conciergerie, r.depenses, r.a_verser]),
        [
          ['Studio Vieux-Port', 6, 720, 108, 122.4, 18.9, 470.7],
          ['T2 Canebière', 9, 900, 0, 180, 25, 695],
          ['Loft Panier', 0, 0, 0, 0, 85, -85],
        ],
      );
      assert.match(releves[2].html, /restant à votre charge/);
      assert.equal(sortie(rd, 'Lire les dépenses').length, 4, 'les dépenses ne doivent être lues qu\'une fois');
    },
  },
  {
    nom: 'Alerte double réservation',
    fichier: '05-alerte-double-reservation',
    id: 'test05doublerese',
    verifier(rd) {
      const [alerte] = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(alerte.conflits.map((c) => [c.logement, c.premier.debut, c.second.debut]), [['Studio Vieux-Port', '2027-03-15', '2027-03-16']]);
      assert.deepEqual(alerte.erreurs, ['Loft Panier (Airbnb) : calendrier injoignable ou invalide']);
    },
  },
];

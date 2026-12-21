// Scenarios of the training-organisation workflows, run on 15 March 2027.
import { strict as assert } from 'node:assert';
import { courriels, sortie } from '../outils.mjs';

export const secteur = 'formation';

const feuilles = { 'Lire les sessions': 'sessions.csv', 'Lire les inscriptions': 'inscriptions.csv' };
const quiEtQuoi = (elements, champ) => elements.map((e) => [e.id_inscription, e[champ]]);

export const scenarios = [
  {
    nom: 'Convocations et rappels',
    fichier: '01-convocations-et-rappels',
    id: 'testf01convocati',
    feuilles,
    verifier(rd) {
      const messages = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(quiEtQuoi(messages, 'type'), [['I01', 'convocation'], ['I03', 'convocation'], ['I05', 'convocation'], ['I06', 'rappel'], ['I07', 'convocation']]);
      assert.equal(messages[0].sujet, 'Convocation : Excel perfectionnement, lundi 22 mars 2027');
      assert.match(messages[4].texte, /Lieu : À distance : https:\/\/visio\.example\.com\/management/);
      assert.equal(messages[3].convocation_envoyee, '2027-03-09 10:00', 'le rappel ne doit pas toucher à la date de convocation');
      assert.ok(messages[3].rappel_envoye, 'le rappel doit être daté');
      const [groupe] = sortie(rd, 'Aperçu des signalements');
      assert.deepEqual(quiEtQuoi(groupe.signalements, 'anomalie'), [['I02', 'adresse e-mail invalide']]);
      assert.equal(rd['Envoyer au stagiaire'], undefined);
    },
  },
  {
    nom: 'Convocations et rappels, envoi réel vers un SMTP local',
    fichier: '01-convocations-et-rappels',
    id: 'testf01convocsmt',
    config: { mode_test: false },
    feuilles,
    neutraliser: ['Noter l\'envoi dans le tableau'],
    smtp: true,
    verifier(rd) {
      assert.equal(sortie(rd, 'Envoyer au stagiaire').length, 5);
      assert.ok(courriels.some((c) => c.includes('alice.moreau@example.com')), 'la convocation doit arriver au serveur SMTP');
      assert.ok(courriels.some((c) => c.includes('equipe-formation@example.com')), 'le signalement doit arriver à l\'équipe');
    },
  },
  {
    nom: 'Relance des dossiers incomplets',
    fichier: '02-relance-dossiers-incomplets',
    id: 'testf02relancedo',
    feuilles,
    verifier(rd) {
      const relances = sortie(rd, 'Aperçu des relances');
      assert.deepEqual(quiEtQuoi(relances, 'email'), [['I02', 'rh@garage.example.com'], ['I05', 'emma.blanc@example.com'], ['I07', 'rh@transports.example.com']]);
      assert.match(relances[1].texte, /le questionnaire de positionnement : https:\/\/forms\.example\.com\/positionnement/);
      assert.match(relances[0].texte, /la convention de formation signée/);
      const [synthese] = sortie(rd, 'Aperçu de la synthèse');
      assert.deepEqual(synthese.incomplets, ['I07']);
      assert.equal(synthese.anomalies.length, 1);
      assert.match(synthese.anomalies[0], /^I02 .*questionnaire de positionnement/);
    },
  },
  {
    nom: 'Questionnaires de satisfaction',
    fichier: '03-questionnaires-de-satisfaction',
    id: 'testf03satisfact',
    feuilles,
    verifier(rd) {
      const envois = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(quiEtQuoi(envois, 'type'), [['I09', 'chaud'], ['I11', 'chaud'], ['I20', 'froid']]);
      assert.equal(envois[0].lien, 'https://forms.example.com/satisfaction-chaud?inscription=I09');
      assert.match(envois[2].texte, /terminée le mercredi 13 janvier 2027/);
      assert.equal(rd['Aperçu des signalements'], undefined);
    },
  },
  {
    nom: 'Remplissage des sessions',
    fichier: '04-remplissage-des-sessions',
    id: 'testf04remplissa',
    feuilles,
    verifier(rd) {
      const [point] = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(point.sessions.map((s) => [s.id_session, s.inscrits, s.etat, s.decision_urgente, s.decision_depassee]), [
        ['S02', 3, 'sous_minimum', true, true],
        ['S01', 4, 'ok', false, false],
        ['S04', 3, 'sous_minimum', true, false],
        ['S05', 4, 'complete', false, false],
      ]);
      assert.equal(point.sujet, 'Remplissage des sessions : 2 décision(s) à prendre');
    },
  },
  {
    nom: 'Attestations d\'assiduité',
    fichier: '05-attestations-d-assiduite',
    id: 'testf05attestati',
    feuilles: { ...feuilles, 'Lire les émargements': 'emargement.csv' },
    verifier(rd) {
      const attestations = sortie(rd, 'Aperçu sans envoi');
      assert.deepEqual(attestations.map((a) => [a.id_inscription, a.heures_realisees, a.heures_prevues, a.taux_assiduite]), [['I09', 14, 14, 100], ['I10', 10.5, 14, 75]]);
      assert.match(attestations[1].texte, /Durée réalisée : 10,5 heures sur 14 heures prévues \(75 %\)/);
      assert.equal(attestations[1].copie, 'rh@garage.example.com');
      const [groupe] = sortie(rd, 'Aperçu des signalements');
      assert.deepEqual(groupe.signalements.map((s) => s.id_inscription), ['I10', 'I11']);
      assert.match(groupe.signalements[0].motif, /^assiduité de 75 %/);
      assert.equal(groupe.signalements[1].motif, 'émargement incomplet');
    },
  },
  {
    nom: 'Attestations d\'assiduité, envoi réel avec l\'entreprise en copie',
    fichier: '05-attestations-d-assiduite',
    id: 'testf05attestsmt',
    config: { mode_test: false },
    feuilles: { ...feuilles, 'Lire les émargements': 'emargement.csv' },
    neutraliser: ['Noter l\'envoi dans le tableau'],
    smtp: true,
    verifier(rd) {
      assert.equal(sortie(rd, 'Envoyer l\'attestation').length, 2);
      const message = courriels.find((c) => /^To: jules\.bertrand@example\.com/m.test(c));
      assert.ok(message, 'l\'attestation doit arriver au serveur SMTP');
      assert.match(message, /^Cc: rh@garage\.example\.com/m);
    },
  },
];

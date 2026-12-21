// Runs each workflow on a throwaway local n8n with the mock data, then checks the results.
//
// Usage: N8N_BIN=<n8n folder>/node_modules/n8n/bin/n8n node tests/lancer-tests.mjs [file filter]
// Without N8N_BIN, the `n8n` command on the PATH is used.
//
// Each scenario gets its own n8n home folder, so scenarios run in parallel and nothing touches
// an existing instance. Google Sheets nodes are swapped for Code nodes returning the mock CSV
// rows; calendars are served by a local HTTP server; e-mails go to a local SMTP sink.
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer as serveurHttp } from 'node:http';
import { createServer as serveurTcp } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { strict as assert } from 'node:assert';

const RACINE = resolve(import.meta.dirname, '..');
const DONNEES = join(RACINE, 'conciergerie', 'donnees-fictives');
const WORKFLOWS = join(RACINE, 'conciergerie', 'workflows');
const N8N_BIN = process.env.N8N_BIN;
const JOUR = '2027-03-15';
const MOIS = '2027-02';

// --- Local services ----------------------------------------------------------

function ecouter(serveur) {
  return new Promise((ok) => serveur.listen(0, '127.0.0.1', () => ok(serveur.address().port)));
}

// Serves the mock iCal files; any other path answers 404, like a revoked calendar link.
const serveurCalendriers = serveurHttp((requete, reponse) => {
  const fichier = join(DONNEES, 'ical', requete.url.replace(/[^\w.-]/g, ''));
  if (!existsSync(fichier)) return reponse.writeHead(404).end();
  reponse.writeHead(200, { 'content-type': 'text/calendar' }).end(readFileSync(fichier));
});

// Minimal SMTP sink: accepts every message and keeps it for the checks.
const courriels = [];
const serveurSmtp = serveurTcp((socket) => {
  let tampon = '';
  let dansData = false;
  socket.write('220 sink ESMTP\r\n');
  socket.on('data', (morceau) => {
    tampon += morceau.toString('utf8');
    while (true) {
      if (dansData) {
        const fin = tampon.indexOf('\r\n.\r\n');
        if (fin < 0) return;
        courriels.push(tampon.slice(0, fin));
        tampon = tampon.slice(fin + 5);
        dansData = false;
        socket.write('250 OK\r\n');
        continue;
      }
      const finLigne = tampon.indexOf('\r\n');
      if (finLigne < 0) return;
      const commande = tampon.slice(0, finLigne).toUpperCase();
      tampon = tampon.slice(finLigne + 2);
      if (commande.startsWith('EHLO')) socket.write('250-sink\r\n250 8BITMIME\r\n');
      else if (commande.startsWith('DATA')) { dansData = true; socket.write('354 Go\r\n'); }
      else if (commande.startsWith('QUIT')) { socket.end('221 Bye\r\n'); return; }
      else socket.write('250 OK\r\n');
    }
  });
});

// --- Workflow preparation ----------------------------------------------------

function lireCsv(fichier) {
  const [entetes, ...lignes] = readFileSync(join(DONNEES, fichier), 'utf8').trim().split(/\r?\n/).map((ligne) => {
    const cellules = [];
    let courant = '';
    let entreGuillemets = false;
    for (const c of ligne) {
      if (c === '"') entreGuillemets = !entreGuillemets;
      else if (c === ',' && !entreGuillemets) { cellules.push(courant); courant = ''; }
      else courant += c;
    }
    return [...cellules, courant];
  });
  return lignes.map((cellules) => Object.fromEntries(entetes.map((e, i) => [e, cellules[i] ?? ''])));
}

function preparer(scenario, ports) {
  const workflow = JSON.parse(readFileSync(join(WORKFLOWS, `${scenario.fichier}.json`), 'utf8'));
  workflow.id = scenario.id;
  const valeurs = { mode_test: true, date_reference: JOUR, mois: MOIS, ...scenario.config };
  for (const champ of workflow.nodes.find((n) => n.name === 'Config').parameters.assignments.assignments) {
    if (champ.name === 'calendriers') {
      const liste = JSON.parse(champ.value).map((c) => ({
        ...c,
        url: `http://127.0.0.1:${ports.http}/${`${c.logement}-${c.plateforme}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-')}.ics`,
      }));
      champ.value = JSON.stringify(liste);
    } else if (champ.name in valeurs) {
      champ.value = valeurs[champ.name];
    }
  }
  for (const [nom, csv] of Object.entries(scenario.feuilles ?? {})) {
    const noeud = workflow.nodes.find((n) => n.name === nom);
    Object.assign(noeud, {
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      parameters: { jsCode: `return ${JSON.stringify(lireCsv(csv))}.map((json) => ({ json }));` },
    });
    delete noeud.retryOnFail;
  }
  if (scenario.smtp) {
    for (const noeud of workflow.nodes.filter((n) => n.type === 'n8n-nodes-base.emailSend')) {
      noeud.credentials = { smtp: { id: 'smtptest00000001', name: 'SMTP de test' } };
    }
  }
  return workflow;
}

// --- n8n CLI -----------------------------------------------------------------

// Output goes to files: n8n exits right after printing, which can cut a piped stdout short.
function n8n(args, env, dossier) {
  const [commande, parametres, shell] = N8N_BIN ? [process.execPath, [N8N_BIN, ...args], false] : ['n8n', args, process.platform === 'win32'];
  const [sortie, erreurs] = ['sortie.txt', 'erreurs.txt'].map((nom) => join(dossier, nom));
  const descripteurs = [openSync(sortie, 'w'), openSync(erreurs, 'w')];
  return new Promise((ok, echec) => {
    const processus = spawn(commande, parametres, { env: { ...process.env, ...env }, shell, stdio: ['ignore', ...descripteurs], timeout: 180_000 });
    processus.on('error', echec);
    processus.on('close', (code) => {
      descripteurs.forEach(closeSync);
      if (code === 0) ok(readFileSync(sortie, 'utf8'));
      else echec(new Error(`n8n ${args[0]} a échoué (code ${code}) :\n${readFileSync(erreurs, 'utf8').slice(-2000)}`));
    });
  });
}

async function executer(scenario, index, ports) {
  const dossier = mkdtempSync(join(tmpdir(), 'n8n-tests-'));
  const env = {
    N8N_USER_FOLDER: dossier,
    N8N_PORT: String(5800 + index),
    N8N_RUNNERS_BROKER_PORT: String(5900 + index),
    N8N_DIAGNOSTICS_ENABLED: 'false',
  };
  try {
    const fichier = join(dossier, 'workflow.json');
    writeFileSync(fichier, JSON.stringify(preparer(scenario, ports)));
    await n8n(['import:workflow', `--input=${fichier}`], env, dossier);
    for (const autre of scenario.importerAussi ?? []) await n8n(['import:workflow', `--input=${join(WORKFLOWS, `${autre}.json`)}`], env, dossier);
    if (scenario.smtp) {
      const identifiants = join(dossier, 'smtp.json');
      writeFileSync(identifiants, JSON.stringify([{
        id: 'smtptest00000001',
        name: 'SMTP de test',
        type: 'smtp',
        data: { user: '', password: '', host: '127.0.0.1', port: ports.smtp, secure: false, disableStartTls: true },
      }]));
      await n8n(['import:credentials', `--input=${identifiants}`], env, dossier);
    }
    const sortie = await n8n(['execute', `--id=${scenario.id}`, '--rawOutput'], env, dossier);
    // n8n may print log lines before the JSON document, which starts on a line of its own.
    const execution = JSON.parse(sortie.slice(sortie.search(/^\{$/m)));
    return execution.data.resultData.runData;
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

// Items a node sent on one of its outputs (0 = main or "true", 1 = "false").
function sortie(runData, noeud, branche = 0) {
  return runData[noeud]?.[0]?.data?.main?.[branche]?.map((i) => i.json) ?? [];
}

// --- Scenarios ---------------------------------------------------------------

const scenarios = [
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

// --- Run ---------------------------------------------------------------------

const ports = { http: await ecouter(serveurCalendriers), smtp: await ecouter(serveurSmtp) };
const filtre = process.argv[2];
const choisis = scenarios.filter((s) => !filtre || s.fichier.includes(filtre));
const resultats = await Promise.allSettled(choisis.map(async (scenario, index) => scenario.verifier(await executer(scenario, index, ports))));

let echecs = 0;
resultats.forEach((resultat, index) => {
  if (resultat.status === 'fulfilled') console.log(`ok      ${choisis[index].nom}`);
  else {
    echecs++;
    console.log(`ÉCHEC   ${choisis[index].nom}\n${resultat.reason.message}\n`);
  }
});
serveurCalendriers.close();
serveurSmtp.close();
console.log(`\n${choisis.length - echecs}/${choisis.length} scénarios réussis`);
process.exit(echecs ? 1 : 0);

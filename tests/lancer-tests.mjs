// Runs each workflow on a throwaway local n8n with the mock data, then checks the results.
//
// Usage: N8N_BIN=<n8n folder>/node_modules/n8n/bin/n8n node tests/lancer-tests.mjs [filter, e.g. formation/03]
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
import { courriels } from './outils.mjs';

const RACINE = resolve(import.meta.dirname, '..');
const donnees = (secteur) => join(RACINE, secteur, 'donnees-fictives');
const workflows = (secteur) => join(RACINE, secteur, 'workflows');
const N8N_BIN = process.env.N8N_BIN;
const JOUR = '2027-03-15';
const MOIS = '2027-02';

// --- Local services ----------------------------------------------------------

function ecouter(serveur) {
  return new Promise((ok) => serveur.listen(0, '127.0.0.1', () => ok(serveur.address().port)));
}

// Serves the mock iCal files; any other path answers 404, like a revoked calendar link.
const serveurCalendriers = serveurHttp((requete, reponse) => {
  const fichier = join(donnees('conciergerie'), 'ical', requete.url.replace(/[^\w.-]/g, ''));
  if (!existsSync(fichier)) return reponse.writeHead(404).end();
  reponse.writeHead(200, { 'content-type': 'text/calendar' }).end(readFileSync(fichier));
});

// Minimal SMTP sink: accepts every message and keeps it for the checks.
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

function lireCsv(secteur, fichier) {
  const [entetes, ...lignes] = readFileSync(join(donnees(secteur), fichier), 'utf8').trim().split(/\r?\n/).map((ligne) => {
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
  const workflow = JSON.parse(readFileSync(join(workflows(scenario.secteur), `${scenario.fichier}.json`), 'utf8'));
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
      parameters: { jsCode: `return ${JSON.stringify(lireCsv(scenario.secteur, csv))}.map((json) => ({ json }));` },
    });
    delete noeud.retryOnFail;
  }
  // Nodes that would reach a real service, such as writing back to Google Sheets, become no-ops.
  for (const nom of scenario.neutraliser ?? []) {
    const noeud = workflow.nodes.find((n) => n.name === nom);
    Object.assign(noeud, { type: 'n8n-nodes-base.noOp', typeVersion: 1, parameters: {} });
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
    for (const autre of scenario.importerAussi ?? []) await n8n(['import:workflow', `--input=${join(workflows(scenario.secteur), `${autre}.json`)}`], env, dossier);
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

// --- Scenarios ---------------------------------------------------------------

const secteurs = await Promise.all(['conciergerie', 'formation', 'btp'].map((nom) => import(`./scenarios/${nom}.mjs`)));
const scenarios = secteurs.flatMap(({ secteur, scenarios }) => scenarios.map((scenario) => ({ ...scenario, secteur })));

// --- Run ---------------------------------------------------------------------

const ports = { http: await ecouter(serveurCalendriers), smtp: await ecouter(serveurSmtp) };
const filtre = process.argv[2];
const choisis = scenarios.filter((s) => !filtre || `${s.secteur}/${s.fichier}`.includes(filtre));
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

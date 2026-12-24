// Sprachaufnahmen mit ElevenLabs: Sammelt alle Ansagen der App, erzeugt für jeden Satz, der noch
// keine Aufnahme hat, eine MP3 in assets/stimme/ und schreibt assets/stimme/index.json.
// Die App spielt dann diese Dateien ab statt der Browser-Vorlesestimme (siehe Voice in src/sound.js).
//
//   node tools/stimme.js               fehlende Aufnahmen erzeugen
//   node tools/stimme.js --liste       nur anzeigen, was gesprochen wird und was fehlt (kostet nichts)
//   node tools/stimme.js --aufraeumen  zusätzlich Aufnahmen löschen, deren Satz nicht mehr vorkommt
//   node tools/stimme.js --en          dasselbe auf Englisch: Sätze aus src/lang/en.js, Aufnahmen in
//                                      assets/stimme/en/ mit der englischen Stimme (ELEVENLABS_VOICE_ID_EN)
//                                      (sonst bleiben sie: manche Sätze fallen beim Mithören nur zufällig)
//
// Braucht ELEVENLABS_API_KEY (Umgebungsvariable oder Datei .env im Projektordner).
// Stimme und Modell lassen sich mit ELEVENLABS_VOICE_ID und ELEVENLABS_MODEL ändern;
// dann werden alle Sätze neu aufgenommen.
// Weitere Sätze, die nirgends im Code stehen, kommen in data/ansagen.json (Liste von Texten).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sentences, pieceKey } from '../src/sound.js';
import { spoken } from '../src/spoken.js';
import { setDictionary, tr } from '../src/i18n.js';
import EN from '../src/lang/en.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = new Set(process.argv.slice(2));
// Englisch: Jede Ansage wird so übersetzt, wie die App sie zeigt (sentences() übersetzt selbst)
const ENGLISH = args.has('--en');
if (ENGLISH) setDictionary(EN);
const out = join(root, ENGLISH ? 'assets/stimme/en' : 'assets/stimme');

// .env lesen, falls vorhanden (KEY=wert pro Zeile)
if (existsSync(join(root, '.env'))) {
  for (const line of readFileSync(join(root, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const VOICE = {
  id: ENGLISH
    ? process.env.ELEVENLABS_VOICE_ID_EN || 'IKne3meq5aSn9XLyUdCD' // englische Trainerstimme
    : process.env.ELEVENLABS_VOICE_ID || 'MBBrqC8SDLOOWSvNd9nF', // deutsche Trainerstimme
  model: process.env.ELEVENLABS_MODEL || 'eleven_v4',
  settings: { stability: 0.54, similarity_boost: 0.75 },
};

/**
 * Prüft, ob die eingestellte Stimme im ElevenLabs-Konto verfügbar ist. Wenn nicht, wird eine Stimme
 * aus dem Konto genommen: zuerst eine mit dem Namen aus ELEVENLABS_VOICE_NAME (Standard "Roger"),
 * sonst eine deutsche, sonst die erste. So scheitert die Aufnahme nicht an einer fehlenden Stimme.
 */
async function resolveVoice(key) {
  const get = async (path) => {
    const res = await fetch(`https://api.elevenlabs.io${path}`, { headers: { 'xi-api-key': key } });
    return { ok: res.ok, status: res.status, body: res.ok ? await res.json() : await res.text() };
  };
  const own = await get(`/v1/voices/${VOICE.id}`);
  if (own.ok) return;
  // Schlüssel darf Stimmen nicht lesen: einfach mit der eingestellten Stimme versuchen
  if (own.status === 401) return;
  if (ENGLISH || process.env.ELEVENLABS_VOICE_ID) throw new Error(`Stimme ${VOICE.id} gibt es in diesem Konto nicht.`);
  const list = await get('/v1/voices');
  if (!list.ok) throw new Error(`Stimme ${VOICE.id} nicht gefunden, und die Stimmenliste ist nicht lesbar (${list.status}). In ElevenLabs beim API-Schlüssel das Recht "Voices: Read" erlauben oder ELEVENLABS_VOICE_ID setzen.`);
  const voices = list.body.voices ?? [];
  if (!voices.length) throw new Error('Im ElevenLabs-Konto ist keine Stimme verfügbar.');
  const want = (process.env.ELEVENLABS_VOICE_NAME || 'Roger').toLowerCase();
  const german = (v) => /german|deutsch|\bde\b/i.test(JSON.stringify([v.labels, v.verified_languages ?? []]));
  const pick = voices.find((v) => v.name?.toLowerCase().startsWith(want)) ?? voices.find(german) ?? voices[0];
  console.log(`Stimme ${VOICE.id} nicht verfügbar – nehme "${pick.name}" (${pick.voice_id}).`);
  VOICE.id = pick.voice_id;
}

/** Alle Ansagen, die die App machen kann (soweit ohne Namen und Zahlen vorhersehbar). */
async function collect() {
  const said = new Set();
  const add = (text) => sentences(text).forEach((s) => said.add(s));
  const addPiece = (text) => said.add(pieceKey(tr(text)));

  // 1. Hinweise aller Übungen, dazu die wechselnden Einleitungen davor
  const { allGames } = await import('../src/games/index.js');
  const { HINT_INTROS } = await import('../src/cheers.js');
  HINT_INTROS.forEach(add);
  for (const g of allGames) add(g.hint);

  // 2. Feste Texte im Code: say('...') und say: '...'
  const files = (dir) => readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
  for (const file of files(join(root, 'src'))) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/say(?:\(\s*|:\s*)(['"])((?:(?!\1)[^\\$\n])+)\1\s*[),]/g)) add(m[2]);
  }

  // Trick-Trainer: alle Tricks in beide Richtungen, dazu jeder Trick allein als Baustein für Trick-Ketten
  // ("Trick-Kette! Langer Vorhandzieher. Dann: Rückzieher." wird aus Bausteinen zusammengesetzt)
  const { MOVES } = await import('../src/games/tricks.js');
  addPiece('Trick-Kette!');
  addPiece('Dann');
  for (const m of MOVES) {
    for (const label of m.gen ? ['', 'Langer ', 'Kurzer '] : ['']) {
      const full = label + m.name;
      addPiece(full);
      if (!m.only) for (const side of ['rechts', 'links']) add(`${full} nach ${side}`);
    }
  }

  // Bausteine für zusammengesetzte Ansagen (Übungsnamen, Ränge, Abzeichen) und die Anfeuer-Sprüche
  const { allCheers } = await import('../src/cheers.js');
  const { INTRO, INTRO_GO, DONATE } = await import('../src/coach.js');
  add(INTRO);
  add(INTRO_GO);
  add(DONATE);
  // Abschnitte im Rennen (die letzten erreicht das Mithören nicht immer)
  const { ZONES } = await import('../src/games/run.js');
  for (const z of ZONES) addPiece(z.name);
  allCheers().forEach(add);
  for (const g of allGames) addPiece(g.name);
  ['Nächste Übung', 'Nächste Station', 'Neues Abzeichen', 'Wechsel!', 'Jetzt das Finale!', 'Geschafft!',
    'Training geschafft!', 'Wir haben einen Sieger!', 'Unentschieden!',
    'Du brauchst einen Stern.', 'Du brauchst zwei Sterne.', 'Du brauchst drei Sterne.',
    // Ergebnis (Karriere) und Trainingsplan (trainer.js)
    'Nochmal!', 'Fertig!', 'Station geschafft! Weiter geht’s.', 'Station wieder geschafft.', 'Pause.', 'Super gemacht.'].forEach(addPiece);
  const { RANKS, BADGES, addGameBadges } = await import('../src/profile.js');
  const { allCategories: everyCat } = await import('../src/games/index.js');
  addGameBadges(everyCat); // je Übung ein Abzeichen für den ersten Stern
  for (const r of RANKS) add(`Du bist jetzt ${r.name ?? r}!`);
  for (const b of BADGES) { addPiece(b.name); add(b.desc); } // feste Zahlen werden als Wörter gesprochen (spoken)
  // Tagesaufgaben, Schatzkiste und Ziele (wie in goals.js spokenGoal)
  const { missionsFor } = await import('../src/quests.js');
  const { categories, allCategories } = await import('../src/games/index.js');
  for (let d = 0; d < 500; d++) {
    const day = new Date(Date.UTC(2026, 0, 1) + d * 86400000).toISOString().slice(0, 10);
    for (const cats of [categories, allCategories]) for (let leg = 0; leg < 6; leg++) for (const m of missionsFor(day, cats, leg)) addPiece(m.text);
  }
  ['Aufgabe geschafft', 'Joker!', 'Nächste Aufgabe', 'Schatzkiste geöffnet!', 'Neu'].forEach(addPiece);
  // Schatzkisten und Fundstücke (wie in unlockshow.js entrySay und goals.js)
  const { CHESTS } = await import('../src/quests.js');
  const { TREASURES } = await import('../src/schaetze.js');
  const { entrySay } = await import('../src/unlockshow.js');
  for (const c of CHESTS) for (const head of ['Nur noch eine Aufgabe', 'Noch zwei Aufgaben', 'Drei Aufgaben']) addPiece(`${head} bis zur ${c.dat}`);
  for (const it of TREASURES) for (const first of [true, false]) add(entrySay({ kind: 'chest', item: it, first }));
  add(entrySay({ kind: 'chest', item: null, first: true }));
  for (const r of ['Gewöhnlich', 'Selten', 'Episch', 'Legendär']) for (const it of TREASURES) add(`${it.name}. ${r}.`);
  add('Den hast du noch nicht. Vielleicht in der nächsten Kiste!');
  for (const it of TREASURES) add(`${it.name}.`);
  for (const o of ['erste', 'zweite', 'dritte']) add(`Der ${o} Stern ist ganz nah – probier es nochmal!`);
  for (const r of RANKS) add(`Bald bist du ${r.name}!`);

  // 3. Was die Übungen beim Spielen sagen: jede Übung auf jeder Stufe ein paar Mal durchspielen und mithören
  const { PlayScene } = await import('../src/play.js');
  const { newProfile } = await import('../src/profile.js');
  const { setFieldMeters } = await import('../src/engine.js');
  setFieldMeters(2);
  const silent = new Proxy({}, { get: () => () => {} });
  const log = console.log;
  console.log = () => {}; // Spiele schreiben gelegentlich Hinweise in die Konsole
  try {
    for (const game of allGames) {
      for (const level of [1, 2, 3, 1, 2, 3, 1, 2, 3]) {
        let done = false;
        const app = {
          engine: { field: { w: 1000, h: 1000, scale: 1 }, shake() {} },
          config: { speed: 1, demos: false },
          profile: newProfile('Test'),
          sound: silent, music: silent, voice: { say: (t) => { if (!/\d/.test(t) && !t.startsWith('Trick-Kette')) add(t); } }, // Zahlen variieren zu stark
          palette: () => ['hsl(212 90% 55%)', 'hsl(196 90% 55%)', 'hsl(226 90% 62%)', 'hsl(204 90% 72%)'],
          save() {}, menu() {},
          record: () => ({ xp: 0, badges: [] }),
          result: () => { done = true; },
        };
        const scene = new PlayScene(app, game, level);
        scene.layout();
        const ball = { x: 500, y: 500, vx: 0, vy: 0, visible: true };
        const dt = 1 / 30;
        for (let i = 0; i < 30 * 200 && !done; i++) {
          const t = i * dt;
          const x = 500 + 380 * Math.sin(t * 1.3), y = 560 + 330 * Math.sin(t * 2.1 + 1);
          Object.assign(ball, { vx: (x - ball.x) / dt, vy: (y - ball.y) / dt, x, y });
          scene.update(dt, ball);
        }
      }
    }
  } finally {
    console.log = log;
  }

  // Einladungen zu den kommenden Spielen der ersten Herren und Damen (data/spiele.csv)
  const { parseMatches, invitations, kickoff } = await import('../src/matches.js');
  const csvFile = join(root, 'data/spiele.csv');
  if (existsSync(csvFile) && !ENGLISH) { // Gegner-Namen sind deutsch ausgesprochen – auf Englisch keine Einladung
    for (const m of parseMatches(readFileSync(csvFile, 'utf8'))) if (kickoff(m) > new Date()) invitations(m, true).forEach(add);
  }

  // 4. Eigene Zusätze
  const extra = join(root, 'data/ansagen.json');
  if (existsSync(extra)) JSON.parse(readFileSync(extra, 'utf8')).forEach(add);

  // Englisch: was (noch) nicht übersetzt ist, nicht mit der englischen Stimme aufnehmen
  const german = (s) => /[äöüßÄÖÜ]|\b(und|der|die|das|ist|du|nicht|ein|eine|mit|auf|zu|noch|dich|dir)\b/i.test(s);
  return [...said].filter((s) => /[a-zäöüß]/i.test(s) && !(ENGLISH && german(s))).sort((a, b) => a.localeCompare(b, 'de'));
}

/** Was ElevenLabs bekommt: auf Deutsch Zahlen als Wörter, Englisch liest Ziffern selbst richtig. */
const say = (text) => (ENGLISH ? text : spoken(text));

/** Dateiname: lesbarer Anfang plus Prüfsumme über Text, Stimme und Modell. */
function fileName(text) {
  const slug = text.toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');
  const hash = createHash('sha1').update(JSON.stringify([say(text), VOICE])).digest('hex').slice(0, 8);
  return `${slug || 'satz'}-${hash}.mp3`;
}

async function record(text, key) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE.id}?output_format=mp3_44100_128`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text: say(text), model_id: VOICE.model, language_code: ENGLISH ? 'en' : 'de', voice_settings: VOICE.settings }),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status === 429 && attempt < 5) { await new Promise((r) => setTimeout(r, 2000 * attempt)); continue; }
    throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
}

const lines = await collect();
const key = process.env.ELEVENLABS_API_KEY;
mkdirSync(out, { recursive: true });
function plan() {
  const index = Object.fromEntries(lines.map((t) => [t, fileName(t)]));
  // Bisherige Aufnahmen behalten (gleiche Stimme, gleiches Modell), außer beim Aufräumen
  if (!args.has('--aufraeumen') && existsSync(join(out, 'index.json'))) {
    for (const t of Object.keys(JSON.parse(readFileSync(join(out, 'index.json'), 'utf8')))) index[t] ??= fileName(t);
  }
  return { index, missing: Object.keys(index).filter((t) => !existsSync(join(out, index[t]))) };
}
let { index, missing } = plan();
// Stimme nur prüfen, wenn wirklich etwas aufzunehmen ist; ändert sie sich, neu planen
if (key && missing.length && !args.has('--liste')) {
  const before = VOICE.id;
  await resolveVoice(key);
  if (VOICE.id !== before) ({ index, missing } = plan());
}

if (args.has('--liste')) {
  for (const t of lines) console.log(`${missing.includes(t) ? 'FEHLT' : 'ok   '}  ${t}`);
  const chars = missing.reduce((n, t) => n + t.length, 0);
  console.log(`\n${lines.length} Sätze, davon ${missing.length} ohne Aufnahme (${chars} Zeichen).`);
  process.exit(0);
}

if (missing.length && !key) {
  console.error('ELEVENLABS_API_KEY fehlt (Umgebungsvariable oder .env).');
  process.exit(1);
}

// Bisheriger Index: Solange ein Satz noch nicht neu aufgenommen ist (etwa nach einem Stimmenwechsel),
// spielt die App weiter die alte Aufnahme.
const indexFile = join(out, 'index.json');
const prev = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : {};
const has = (f) => f && existsSync(join(out, f));
function writeIndex() {
  const now = {};
  for (const t of Object.keys(index)) {
    if (has(index[t])) now[t] = index[t];
    else if (has(prev[t])) now[t] = prev[t];
  }
  writeFileSync(indexFile, JSON.stringify(now, null, 1) + '\n');
  return now;
}

let failed = 0;
for (const [i, text] of missing.entries()) {
  try {
    writeFileSync(join(out, index[text]), await record(text, key));
    console.log(`[${i + 1}/${missing.length}] ${text}`);
    if ((i + 1) % 20 === 0) writeIndex(); // Zwischenstand sichern, falls der Lauf abbricht
  } catch (e) {
    failed++;
    console.error(`Fehler bei "${text}": ${e.message}`);
    // Schlüssel falsch, Tarif oder Guthaben reicht nicht, Stimme oder Modell unbekannt: nicht weiter versuchen
    if (/ElevenLabs (401|402|403|404)|model/i.test(e.message)) break;
  }
}

// Index schreiben, Aufnahmen aufräumen, die nirgends mehr gebraucht werden
const final = writeIndex();
const keep = new Set(Object.values(final));
for (const f of readdirSync(out)) if (f.endsWith('.mp3') && !keep.has(f)) unlinkSync(join(out, f));
const fresh = Object.keys(final).filter((t) => final[t] === index[t]).length;
console.log(`${keep.size} Aufnahmen bereit (${fresh} mit der aktuellen Stimme)${failed ? `, ${failed} fehlgeschlagen` : ''}.`);
process.exit(failed ? 1 : 0);

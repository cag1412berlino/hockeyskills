/**
 * Der Schatzpfad des Tages: zehn Stationen, eine nach der anderen. Jede Station ist eine kleine Aufgabe
 * (eine bestimmte Übung, ein Schwerpunkt, Sterne, Punkte, eine Serie …). Jede Runde schafft höchstens
 * eine Station – so sind es um die zehn Runden am Tag, mit viel Abwechslung.
 * Auf dem Weg stehen vier Schatzkisten (nach Station 2, 4, 7 und 10): blau, silbern, golden und zum
 * Schluss die Diamant-Kiste mit zwei Fundstücken. Je besser die Kiste, desto größer die Chance auf
 * seltene Stücke (siehe schaetze.js). Doppelte gibt es nicht; ist alles gesammelt, gibt es Punkte.
 * Wer an einer kniffligen Station zweimal scheitert, bekommt sie beim dritten Versuch geschenkt (Joker),
 * damit niemand am Pfad hängen bleibt.
 * Der Pfad ist für alle Spieler am selben Tag gleich. Dieses Modul kennt weder Bildschirm noch Speicher.
 */
import { TREASURES } from './schaetze.js';

/** Die alten Sammelstücke zum Anlegen (Ballschweif, Kopfbedeckung) – für die Sammlung im Profil. */
export const ITEMS = TREASURES.filter((t) => t.kind);

export const STATIONS = 10;

/** Die Kisten auf dem Pfad: nach welcher Station, wie sie heißt, Punkte, Fundstücke, Chancen je Seltenheit. */
export const CHESTS = [
  { at: 2, tier: 1, name: 'Blaue Kiste', xp: 100, items: 1, odds: [0, 70, 25, 5, 0] },
  { at: 4, tier: 2, name: 'Silberkiste', xp: 200, items: 1, odds: [0, 45, 40, 13, 2] },
  { at: 7, tier: 3, name: 'Goldkiste', xp: 300, items: 1, odds: [0, 20, 45, 28, 7] },
  { at: 10, tier: 4, name: 'Diamant-Kiste', xp: 600, items: 2, odds: [0, 0, 45, 40, 15] },
];

/** Gesamtpunkte, die die Kisten eines Tages bringen (für Tests und Ansagen). */
export const CHEST_XP = CHESTS.reduce((s, c) => s + c.xp, 0);

/** Einfache Zufallszahlen aus einem Text (Datum), damit alle Spieler dieselben Aufgaben haben. */
export function seeded(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const num = (n) => n.toLocaleString('de-DE');

/**
 * Die Aufgaben-Arten. Jede baut aus einer Zufallszahl eine Station { type, target, text, ...}.
 * hard = kann an der Leistung scheitern, dann hilft nach zwei Versuchen der Joker.
 */
const TEMPLATES = {
  any: () => ({ type: 'any', target: 1, text: 'Spiele eine Übung deiner Wahl' }),
  rounds: () => ({ type: 'rounds', target: 2, text: 'Spiele 2 Übungen' }),
  cat: (r, cats) => { const c = cats[Math.floor(r * cats.length)]; return { type: 'cat', cat: c.id, target: 1, text: `Spiele eine Übung aus „${c.name}“` }; },
  game: (r, cats) => {
    const all = cats.flatMap((c) => c.games);
    const g = all[Math.floor(r * all.length)];
    return { type: 'game', game: g.id, target: 1, text: `Spiele „${g.name}“` };
  },
  star: () => ({ type: 'star', target: 1, hard: true, text: 'Hole mindestens einen Stern' }),
  two: () => ({ type: 'two', target: 1, hard: true, text: 'Hole in einer Übung zwei Sterne' }),
  stars: (r) => { const n = 3 + Math.floor(r * 2); return { type: 'stars', target: n, text: `Sammle ${n} Sterne` }; },
  score: (r) => { const n = [400, 600, 800][Math.floor(r * 3)]; return { type: 'score', target: n, hard: true, text: `Schaffe ${num(n)} Punkte in einer Übung` }; },
  points: (r) => { const n = [1200, 1500, 2000][Math.floor(r * 3)]; return { type: 'points', target: n, text: `Sammle ${num(n)} Punkte` }; },
  mult: () => ({ type: 'mult', target: 1, hard: true, text: 'Schaffe eine Serie x3' }),
  level: () => ({ type: 'level', target: 1, text: 'Spiele eine Übung auf „Mittel“ oder „Schwer“' }),
  fresh: () => ({ type: 'fresh', target: 1, text: 'Spiele eine Übung, die du heute noch nicht hattest' }),
  touches: (r) => { const n = [30, 40, 50][Math.floor(r * 3)]; return { type: 'touches', target: n, text: `Schaffe ${n} Ballkontakte` }; },
};

// Der Bauplan eines Tages: was an welcher Station dran sein kann. Leicht anfangen, in der Mitte
// abwechseln, kurz vor den großen Kisten eine kleine Herausforderung.
const PLAN = [
  ['any', 'cat', 'game'],
  ['cat', 'star', 'fresh'],
  ['game', 'touches', 'level'],
  ['two', 'score', 'mult'],
  ['cat', 'fresh', 'game'],
  ['stars', 'points', 'rounds'],
  ['score', 'two', 'mult'],
  ['game', 'cat', 'touches'],
  ['level', 'fresh', 'star'],
  ['two', 'score', 'mult'],
];

/** Die zehn Stationen eines Tages (für alle Spieler gleich). */
export function missionsFor(day, categories) {
  const rnd = seeded(`schatzpfad-${day}`);
  const list = [];
  const usedText = new Set();
  for (const options of PLAN) {
    // eine Art wählen, die heute noch nicht genau so dran war
    let m = null;
    for (let tries = 0; tries < 6; tries++) {
      const type = options[Math.floor(rnd() * options.length)];
      m = TEMPLATES[type](rnd(), categories);
      if (!usedText.has(m.text)) break;
    }
    usedText.add(m.text);
    list.push({ ...m, n: 0, tries: 0 });
  }
  return list;
}

/** Der Pfad des Spielers für heute (legt ihn an, wenn ein neuer Tag begonnen hat). */
export function todaysMissions(p, categories, day) {
  const q = p.missions;
  if (q?.day !== day || q.v !== 2 || !Array.isArray(q.list) || q.list.length !== STATIONS) {
    p.missions = { v: 2, day, list: missionsFor(day, categories), opened: [], played: [], chest: false };
  }
  return p.missions;
}

/** Index der aktuellen Station (oder STATIONS, wenn alles geschafft ist). */
export const currentStation = (quest) => quest.list.findIndex((m) => m.n < m.target) === -1 ? STATIONS : quest.list.findIndex((m) => m.n < m.target);

/** Die nächste Kiste, die noch zu ist (oder null). */
export const nextChest = (quest) => CHESTS.find((c) => !quest.opened.includes(c.at)) ?? null;

/** Wie viel eine Runde zu einer Station beiträgt. */
function gain(m, r, categories, quest) {
  switch (m.type) {
    case 'any': return 1;
    case 'rounds': return 1;
    case 'cat': return categories.find((c) => c.id === m.cat)?.games.some((g) => g.id === r.gameId) ? 1 : 0;
    case 'game': return r.gameId === m.game ? 1 : 0;
    case 'star': return r.stars >= 1 ? 1 : 0;
    case 'two': return r.stars >= 2 ? 1 : 0;
    case 'stars': return r.stars;
    case 'score': return Math.round(r.score) >= m.target ? m.target : 0;
    case 'points': return Math.max(0, Math.round(r.score));
    case 'mult': return (r.maxMult || 1) >= 3 ? 1 : 0;
    case 'level': return r.level >= 2 ? 1 : 0;
    case 'fresh': return quest.played.includes(r.gameId) ? 0 : 1;
    case 'touches': return Math.max(0, Math.round(r.touches || 0));
    default: return 0;
  }
}

/**
 * Zieht für eine Kiste die Fundstücke: je Stück erst die Seltenheit nach den Chancen der Kiste,
 * dann ein noch fehlendes Stück dieser Seltenheit. Fehlt in der Seltenheit nichts mehr, wird
 * eine andere genommen (erst seltener, dann häufiger). rnd = Zufallszahl 0…1.
 */
export function drawTreasures(p, chest, rnd = Math.random) {
  const found = [];
  for (let k = 0; k < chest.items; k++) {
    const missing = TREASURES.filter((t) => !p.items[t.id] && !found.includes(t));
    if (!missing.length) break;
    const total = chest.odds.reduce((a, b) => a + b, 0);
    let x = rnd() * total, rarity = 1;
    for (let i = 1; i < chest.odds.length; i++) { x -= chest.odds[i]; if (x < 0) { rarity = i; break; } }
    // die Diamant-Kiste bringt immer mindestens ein episches Stück
    if (chest.tier === 4 && k === 0) rarity = Math.max(rarity, 3);
    const order = [rarity, ...[1, 2, 3].map((d) => rarity + d), ...[1, 2, 3].map((d) => rarity - d)].filter((v) => v >= 1 && v <= 4);
    for (const want of order) {
      const pool = missing.filter((t) => t.rarity === want);
      if (pool.length) { found.push(pool[Math.floor(rnd() * pool.length)]); break; }
    }
  }
  return found;
}

/**
 * Verbucht eine Runde auf den Schatzpfad. Liefert { done: [Text der geschafften Station],
 * joker: bool, chest: null | { tier, name, xp, items: [Sammelstücke] }, station }.
 * rnd = Zufall für die Fundstücke (für Tests).
 */
export function advanceMissions(p, r, categories, day, rnd = Math.random) {
  const quest = todaysMissions(p, categories, day);
  const i = currentStation(quest);
  const done = [];
  let joker = false;
  if (i < STATIONS) {
    const m = quest.list[i];
    m.tries = (m.tries || 0) + 1;
    m.n = Math.min(m.target, m.n + gain(m, r, categories, quest));
    // Joker: an einer kniffligen Station nach zwei vergeblichen Versuchen geschenkt
    if (m.n < m.target && m.hard && m.tries >= 3) { m.n = m.target; joker = true; }
    if (m.n >= m.target) done.push(m.text);
  }
  if (!quest.played.includes(r.gameId)) quest.played.push(r.gameId);
  let chest = null;
  const reached = currentStation(quest);
  const box = CHESTS.find((c) => c.at <= reached && !quest.opened.includes(c.at));
  if (box) {
    quest.opened.push(box.at);
    p.items ??= {};
    p.gear ??= { trail: null, hat: null };
    const items = drawTreasures(p, box, rnd);
    for (const it of items) {
      p.items[it.id] = day;
      if (it.kind) p.gear[it.kind] = it.id; // Schweif oder Mütze wird gleich angelegt
    }
    chest = { tier: box.tier, name: box.name, xp: items.length ? box.xp : box.xp * 2, items, item: items[0] ?? null };
    p.stats.chests = (p.stats.chests || 0) + 1;
    if (reached >= STATIONS) { quest.chest = true; p.stats.paths = (p.stats.paths || 0) + 1; }
  }
  return { done, joker, chest, station: reached };
}

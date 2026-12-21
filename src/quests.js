/**
 * Die Schatzsuche des Tages: ein Weg ohne Anfang und Ende, auf dem eine Schatzkiste nach der anderen
 * wartet. Bis zur nächsten Kiste gibt es immer drei Aufgaben gleichzeitig: immer 2.000 bis 3.000 Punkte
 * sammeln, dazu etwas Bestimmtes spielen und etwas können – eine Runde kann an allen dreien weiterbringen. Sind alle drei
 * erledigt, geht die Kiste auf und die nächsten drei Aufgaben führen zur nächsten Kiste.
 * Die ersten vier Kisten des Tages werden immer besser (blau, silbern, golden, Diamant) und brauchen
 * mit den Punkteaufgaben zusammen einige Übungen mehr; danach geht die Suche mit weiteren Kisten weiter.
 * Je besser die Kiste, desto größer die Chance auf seltene Stücke (siehe schaetze.js). Doppelte gibt es
 * nicht; ist alles gesammelt, gibt es Punkte.
 * Klappt eine knifflige Aufgabe auch nach ein paar Runden nicht, hilft der Joker.
 * Die Aufgaben sind für alle Spieler am selben Tag gleich. Dieses Modul kennt weder Bildschirm noch Speicher.
 */
import { TREASURES } from './schaetze.js';

/** Die alten Sammelstücke zum Anlegen (Ballschweif, Kopfbedeckung) – für die Sammlung im Profil. */
export const ITEMS = TREASURES.filter((t) => t.kind);

/**
 * Die vier Kisten des Tages: wie sie heißt, Punkte, Fundstücke, Chancen je Seltenheit, ungefähre Runden
 * und wie viele Punkte man für die Kiste erspielen muss (die Punkteaufgabe gibt es bei jeder Kiste).
 */
export const CHESTS = [
  { tier: 1, name: 'Blaue Kiste', dat: 'Blauen Kiste', xp: 100, items: 1, odds: [0, 70, 25, 5, 0], size: 2, points: 2000 },
  { tier: 2, name: 'Silberkiste', dat: 'Silberkiste', xp: 200, items: 1, odds: [0, 45, 40, 13, 2], size: 2, points: 2500 },
  { tier: 3, name: 'Goldkiste', dat: 'Goldkiste', xp: 300, items: 1, odds: [0, 20, 45, 28, 7], size: 3, points: 3000 },
  { tier: 4, name: 'Diamant-Kiste', dat: 'Diamant-Kiste', xp: 600, items: 2, odds: [0, 0, 45, 40, 15], size: 3, points: 3000 },
];

/** Nach der Diamant-Kiste geht es weiter: abwechselnd blaue und silberne Kisten. */
const EXTRA = [
  { tier: 1, name: 'Blaue Kiste', dat: 'Blauen Kiste', xp: 100, items: 1, odds: [0, 70, 25, 5, 0], size: 3, points: 2500 },
  { tier: 2, name: 'Silberkiste', dat: 'Silberkiste', xp: 150, items: 1, odds: [0, 55, 35, 9, 1], size: 3, points: 3000 },
];

/** Die Kiste am Ende von Etappe leg (0 = erste Kiste des Tages). */
export const chestAt = (leg) => CHESTS[leg] ?? EXTRA[(leg - CHESTS.length) % EXTRA.length];

/** Gesamtpunkte, die die vier Kisten eines Tages bringen (für Tests und Ansagen). */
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
 * Die Aufgaben-Arten in zwei Gruppen (dazu kommt immer die Punkteaufgabe). Jede baut aus einer Zufallszahl und der Etappengröße k
 * (so viele Runden sind gedacht) eine Aufgabe { type, target, text, ...}.
 * hard = kann an der Leistung scheitern, dann hilft nach ein paar Runden der Joker.
 */
const GROUPS = [
  // 1. etwas Bestimmtes spielen oder sammeln
  {
    cat: (r, k, cats) => { const c = cats[Math.floor(r * cats.length)]; return { type: 'cat', cat: c.id, target: 1, text: `Spiele eine Übung aus „${c.name}“` }; },
    game: (r, k, cats) => {
      const all = cats.flatMap((c) => c.games);
      const g = all[Math.floor(r * all.length)];
      return { type: 'game', game: g.id, target: 1, text: `Spiele „${g.name}“` };
    },
    fresh: () => ({ type: 'fresh', target: 1, text: 'Spiele eine Übung, die du heute noch nicht hattest' }),
    level: () => ({ type: 'level', target: 1, text: 'Spiele eine Übung auf „Mittel“ oder „Schwer“' }),
    touches: (r, k) => { const n = k * [20, 25, 30][Math.floor(r * 3)]; return { type: 'touches', target: n, text: `Schaffe ${n} Ballkontakte` }; },
  },
  // 2. etwas können
  {
    stars: (r, k) => { const n = k + Math.floor(r * 2); return { type: 'stars', target: n, hard: true, text: `Sammle ${n} Sterne` }; },
    star: () => ({ type: 'star', target: 1, hard: true, text: 'Hole in einer Übung mindestens einen Stern' }),
    two: () => ({ type: 'two', target: 1, hard: true, text: 'Hole in einer Übung zwei Sterne' }),
    mult: () => ({ type: 'mult', target: 1, hard: true, text: 'Schaffe eine Serie x3' }),
    score: (r) => { const n = [400, 600, 800][Math.floor(r * 3)]; return { type: 'score', target: n, hard: true, text: `Schaffe ${num(n)} Punkte in einer Übung` }; },
  },
];

/** Die drei Aufgaben bis zur Kiste von Etappe leg (für alle Spieler gleich). */
export function missionsFor(day, categories, leg = 0) {
  const rnd = seeded(`schatzsuche-${day}-${leg}`);
  const { size: k, points } = chestAt(leg);
  // die Punkteaufgabe ist immer dabei – so wird für jede Kiste richtig trainiert
  const list = [{ type: 'points', target: points, text: `Sammle ${num(points)} Punkte`, n: 0 }];
  for (const group of GROUPS) {
    const types = Object.keys(group);
    const type = types[Math.floor(rnd() * types.length)];
    list.push({ ...group[type](rnd(), k, categories), n: 0 });
  }
  return list;
}

/** Die Schatzsuche des Spielers für heute (legt sie an, wenn ein neuer Tag begonnen hat). */
export function todaysMissions(p, categories, day) {
  const q = p.missions;
  if (q?.day !== day || q.v !== 3 || !Array.isArray(q.list)) {
    p.missions = { v: 3, day, leg: 0, list: missionsFor(day, categories, 0), tries: 0, played: [], chest: false };
  }
  return p.missions;
}

/** Wie viele Aufgaben der aktuellen Etappe noch offen sind. */
export const openTasks = (quest) => quest.list.filter((m) => m.n < m.target);

/** Die Kiste, auf die der Spieler gerade zugeht. */
export const nextChest = (quest) => chestAt(quest.leg);

/** Wie weit der Spieler auf dem Weg zur nächsten Kiste ist (0…1, Teilfortschritt zählt mit). */
export const legProgress = (quest) => quest.list.reduce((s, m) => s + Math.min(1, m.n / m.target), 0) / quest.list.length;

/** Wie viel eine Runde zu einer Aufgabe beiträgt. */
function gain(m, r, categories, quest) {
  switch (m.type) {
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
 * Verbucht eine Runde auf die Schatzsuche. Liefert { done: [Texte der gerade erledigten Aufgaben],
 * joker: bool, chest: null | { tier, name, xp, items: [Sammelstücke] } }.
 * rnd = Zufall für die Fundstücke (für Tests).
 */
export function advanceMissions(p, r, categories, day, rnd = Math.random) {
  const quest = todaysMissions(p, categories, day);
  const done = [];
  let joker = false;
  quest.tries = (quest.tries || 0) + 1;
  const k = chestAt(quest.leg).size;
  for (const m of quest.list) {
    if (m.n >= m.target) continue;
    m.n = Math.min(m.target, m.n + gain(m, r, categories, quest));
    // Joker: Klappt eine knifflige Aufgabe nach zwei Runden mehr als gedacht nicht, ist sie geschenkt
    if (m.n < m.target && m.hard && quest.tries >= k + 2) { m.n = m.target; joker = true; }
    if (m.n >= m.target) done.push(m.text);
  }
  if (!quest.played.includes(r.gameId)) quest.played.push(r.gameId);
  let chest = null;
  if (!openTasks(quest).length) {
    const box = chestAt(quest.leg);
    p.items ??= {};
    p.gear ??= { trail: null, hat: null };
    const items = drawTreasures(p, box, rnd);
    for (const it of items) {
      p.items[it.id] = day;
      if (it.kind) p.gear[it.kind] = it.id; // Schweif oder Mütze wird gleich angelegt
    }
    chest = { tier: box.tier, name: box.name, xp: items.length ? box.xp : box.xp * 2, items, item: items[0] ?? null };
    p.stats.chests = (p.stats.chests || 0) + 1;
    if (quest.leg === CHESTS.length - 1) { quest.chest = true; p.stats.paths = (p.stats.paths || 0) + 1; }
    // weiter zur nächsten Kiste
    quest.leg++;
    quest.list = missionsFor(day, categories, quest.leg);
    quest.tries = 0;
  }
  return { done, joker, chest };
}

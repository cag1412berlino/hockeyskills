/**
 * Die Schatzsuche des Tages: ein Weg ohne Anfang und Ende, auf dem eine Schatzkiste nach der anderen
 * wartet. Bis zur nächsten Kiste gibt es immer drei Aufgaben gleichzeitig: immer 2.000 bis 3.000 Punkte
 * sammeln, dazu etwas Bestimmtes spielen und etwas können – eine Runde kann an allen dreien weiterbringen. Sind alle drei
 * erledigt, geht die Kiste auf und die nächsten drei Aufgaben führen zur nächsten Kiste.
 * Die ersten vier Kisten des Tages werden immer besser (blau, silbern, golden, Diamant) und brauchen
 * mit den Punkteaufgaben zusammen einige Übungen mehr; danach geht die Suche mit weiteren Kisten weiter.
 * Je besser die Kiste, desto größer die Chance auf seltene Stücke (siehe schaetze.js). Doppelte gibt es
 * nicht; ist alles gesammelt, gibt es Punkte.
 * Klappt eine knifflige Aufgabe nach sechs echten Versuchen nicht, hilft der Joker (höchstens einmal je Kiste).
 * Jeder Spieler hat am selben Tag immer dieselben Aufgaben, Geschwister verschiedene. Dieses Modul kennt weder Bildschirm noch Speicher.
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

/** Nach der Diamant-Kiste geht es weiter: blau, silbern und golden im Wechsel – vorn wartet immer etwas. */
const EXTRA = [
  { tier: 1, name: 'Blaue Kiste', dat: 'Blauen Kiste', xp: 100, items: 1, odds: [0, 70, 25, 5, 0], size: 3, points: 2500 },
  { tier: 2, name: 'Silberkiste', dat: 'Silberkiste', xp: 150, items: 1, odds: [0, 55, 35, 9, 1], size: 3, points: 3000 },
  { tier: 3, name: 'Goldkiste', dat: 'Goldkiste', xp: 250, items: 1, odds: [0, 25, 45, 24, 6], size: 3, points: 3000 },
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
  // 1. etwas Bestimmtes spielen
  {
    cat: (r, k, cats) => { const c = cats[Math.floor(r * cats.length)]; return { type: 'cat', cat: c.id, target: 1, text: `Spiele eine Übung aus „${c.name}“` }; },
    game: (r, k, cats) => {
      const all = cats.flatMap((c) => c.games);
      const g = all[Math.floor(r * all.length)];
      return { type: 'game', game: g.id, target: 1, text: `Spiele „${g.name}“` };
    },
    fresh: () => ({ type: 'fresh', target: 1, text: 'Spiele eine Übung, die du heute noch nicht hattest' }),
    level: () => ({ type: 'level', target: 1, text: 'Spiele eine Übung auf „Mittel“ oder „Schwer“' }),
  },
  // 2. etwas können (eine Technik, Sterne, schnelle Treffer, viele Ballkontakte)
  {
    stars: (r, k) => { const n = k + Math.floor(r * 2); return { type: 'stars', target: n, hard: true, text: `Sammle ${n} Sterne` }; },
    star: () => ({ type: 'star', target: 1, hard: true, text: 'Hole einen Stern in einer Übung' }),
    two: () => ({ type: 'two', target: 1, hard: true, text: 'Hole zwei Sterne in einer Übung' }),
    mult: () => ({ type: 'mult', target: 1, hard: true, text: 'Triff sechsmal schnell hintereinander' }),
    catstar: (r, k, cats) => { const c = cats[Math.floor(r * cats.length)]; return { type: 'catstar', cat: c.id, target: 1, hard: true, text: `Hole einen Stern in „${c.name}“` }; },
    touches: (r, k) => { const n = k * [20, 25, 30][Math.floor(r * 3)]; return { type: 'touches', target: n, text: `Berühre den Ball ${n}-mal` }; },
  },
];

/**
 * Die drei Aufgaben bis zur Kiste von Etappe leg. who = Kennung des Spielers: Geschwister bekommen so
 * verschiedene Aufgaben, jeder Spieler aber den ganzen Tag dieselben.
 */
/**
 * Die drei Schwerpunkte, die der Spieler in den letzten 14 Tagen am wenigsten gespielt hat –
 * daraus wählen die Aufgaben „Spiele eine Übung aus …“. So trainiert das Kind von selbst ausgewogen.
 */
export function neglected(p, categories, day) {
  const from = new Date(`${day}T12:00:00`); from.setDate(from.getDate() - 13);
  const start = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
  const recent = (p?.history ?? []).filter((h) => h.d >= start && h.d <= day);
  const ranked = categories
    .filter((c) => c.id !== 'zuzweit' && c.games.some((g) => !g.pair && !g.finale))
    .map((c, i) => ({ c, i, n: recent.filter((h) => c.games.some((g) => g.id === h.g)).length }))
    .sort((x, y) => x.n - y.n || x.i - y.i);
  return ranked.length > 3 ? ranked.slice(0, 3).map((x) => x.c) : null;
}

export function missionsFor(day, categories, leg = 0, who = '', focus = null) {
  const rnd = seeded(`schatzsuche-${day}-${leg}${who ? `-${who}` : ''}`);
  const { size: k, points } = chestAt(leg);
  // die Punkteaufgabe ist immer dabei – so wird für jede Kiste richtig trainiert
  const list = [{ type: 'points', target: points, text: `Sammle ${num(points)} Punkte`, n: 0 }];
  for (const group of GROUPS) {
    const types = Object.keys(group);
    const type = types[Math.floor(rnd() * types.length)];
    list.push({ ...group[type](rnd(), k, focus ?? categories), n: 0 });
  }
  return list;
}

/** Die Schatzsuche des Spielers für heute (legt sie an, wenn ein neuer Tag begonnen hat). */
export function todaysMissions(p, categories, day) {
  const q = p.missions;
  if (q?.day !== day || q.v !== 3 || !Array.isArray(q.list)) {
    p.missions = { v: 3, day, leg: 0, list: missionsFor(day, categories, 0, p.id, neglected(p, categories, day)), tries: 0, played: [], chest: false };
  }
  return p.missions;
}

/** Wie viele Aufgaben der aktuellen Etappe noch offen sind. */
export const openTasks = (quest) => quest.list.filter((m) => m.n < m.target);

/** Die Kiste, auf die der Spieler gerade zugeht. */
export const nextChest = (quest) => chestAt(quest.leg);

/** Wie weit der Spieler auf dem Weg zur nächsten Kiste ist (0…1, Teilfortschritt zählt mit). */
export const legProgress = (quest) => quest.list.reduce((s, m) => s + Math.min(1, m.n / m.target), 0) / quest.list.length;

/** Gehört die Übung gameId zum Schwerpunkt cat? */
const inCat = (categories, cat, gameId) => !!categories.find((c) => c.id === cat)?.games.some((g) => g.id === gameId);

/** Zählt diese Runde als echter Versuch an einer kniffligen Aufgabe? (für den Joker) */
const attempt = (m, r, categories) => m.type !== 'catstar' || inCat(categories, m.cat, r.gameId);

/** So viele echte Versuche, bis der Joker eine knifflige Aufgabe schenkt (höchstens einmal je Kiste). */
export const JOKER_TRIES = 6;

/** Wie viel eine Runde zu einer Aufgabe beiträgt. */
function gain(m, r, categories, quest) {
  switch (m.type) {
    case 'rounds': return 1;
    case 'cat': return inCat(categories, m.cat, r.gameId) ? 1 : 0;
    case 'game': return r.gameId === m.game ? 1 : 0;
    case 'star': return r.stars >= 1 ? 1 : 0;
    case 'two': return r.stars >= 2 ? 1 : 0;
    case 'catstar': return r.stars >= 1 && inCat(categories, m.cat, r.gameId) ? 1 : 0;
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
 * jokers: [davon vom Joker geschenkt], joker: bool, chest: null | { tier, name, xp, items: [Sammelstücke] } }.
 * rnd = Zufall für die Fundstücke (für Tests).
 */
export function advanceMissions(p, r, categories, day, rnd = Math.random) {
  const quest = todaysMissions(p, categories, day);
  const done = [], jokers = [];
  quest.tries = (quest.tries || 0) + 1;
  for (const m of quest.list) {
    if (m.n >= m.target) continue;
    m.n = Math.min(m.target, m.n + gain(m, r, categories, quest));
    // Joker: Klappt eine knifflige Aufgabe nach sechs echten Versuchen nicht, schenkt Robin sie –
    // höchstens eine je Kiste, damit das Können nicht einfach übersprungen wird
    if (m.n < m.target && m.hard && attempt(m, r, categories)) {
      m.tries = (m.tries || 0) + 1;
      if (m.tries >= JOKER_TRIES && !quest.list.some((t) => t.joker)) { m.n = m.target; m.joker = true; jokers.push(m.text); }
    }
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
    quest.list = missionsFor(day, categories, quest.leg, p.id, neglected(p, categories, day));
    quest.tries = 0;
  }
  return { done, jokers, joker: jokers.length > 0, chest };
}

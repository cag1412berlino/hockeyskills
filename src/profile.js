// Spielerprofile: Punkte über alle Übungen (XP), Rang, Abzeichen, Verlauf, Übung des Tages.
// Reine Rechenlogik ohne Browser, damit sie sich testen lässt.

import { advanceMissions } from './quests.js';

export const RANKS = [
  // Eine ordentliche Runde bringt rund 500 bis 1000 Punkte.
  { xp: 0, name: 'Anfänger' },
  { xp: 3000, name: 'Dribbler' },
  { xp: 8000, name: 'Trickser' },
  { xp: 18000, name: 'Techniker' },
  { xp: 35000, name: 'Spielmacher' },
  { xp: 60000, name: 'Kapitän' },
  { xp: 100000, name: 'Profi' },
  { xp: 160000, name: 'Legende' },
  { xp: 1000000, name: 'Clubpräsident' },
];

/** Rang zu einem XP-Stand: Nummer, Name und Fortschritt (0..1) bis zum nächsten Rang. */
export function rankOf(xp) {
  let index = 0;
  while (index < RANKS.length - 1 && xp >= RANKS[index + 1].xp) index++;
  const next = RANKS[index + 1];
  return {
    index,
    name: RANKS[index].name,
    next: next ? next.xp : null,
    progress: next ? (xp - RANKS[index].xp) / (next.xp - RANKS[index].xp) : 1,
  };
}

export function newProfile(name) {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name,
    birthYear: null,   // Geburtsjahr (aus dem eingetragenen Alter), für faire Ranglisten nach Altersklasse
    lefty: false,      // Linkshänder: Vorhand und Rückhand im Tricktrainer gespiegelt
    number: null,      // Rückennummer (1 bis 99)
    kit: 'blau',       // Trikot: 'blau' oder 'weiss'
    career: { stars: {} }, // Karriere: beste Sterne je Station
    xp: 0,
    highscores: {},
    badges: {},        // Abzeichen-id -> Datum
    seen: {},          // Übungen, die schon einmal vorgemacht wurden
    history: [],       // { d: Datum, g: Übung, l: Stufe, s: Punkte, st: Sterne, n: Aktionen (Wechsel, Treffer …), t: Sekunden }
    days: { last: null, streak: 0 },
    daily: null,       // Datum, an dem der Tagesbonus zuletzt geholt wurde
    missions: null,    // Schatzsuche des Tages: { v, day, leg, list, tries, played, chest } (siehe quests.js)
    items: {},         // Sammelstücke aus den Schatzkisten: id -> Datum (siehe schaetze.js)
    gear: { trail: null, hat: null }, // was davon gerade angelegt ist
    stats: { rounds: 0, stars: 0, maxMult: 0, played: {}, best: {}, hard3: false, flawless: 0, sessions: {}, dailyCount: 0, duelWins: 0, maxScore: 0, hardPlayed: {}, topSpeed: 0, hits: 0, bestHits: {}, touches: 0 },
  };
}

/**
 * Ergänzt ein gespeichertes Profil um alles, was ihm fehlt – etwa nach einer neuen Fassung
 * der App, die zusätzliche Angaben kennt. Vorhandene Werte bleiben unangetastet.
 */
export function completeProfile(saved) {
  const fresh = newProfile(saved?.name || 'Spieler');
  const p = { ...fresh, ...saved };
  p.days = { ...fresh.days, ...saved?.days };
  p.stats = { ...fresh.stats, ...saved?.stats };
  p.gear = { ...fresh.gear, ...saved?.gear };
  for (const key of ['highscores', 'badges', 'seen', 'items']) if (!p[key] || typeof p[key] !== 'object') p[key] = {};
  for (const key of ['played', 'best', 'sessions', 'hardPlayed', 'bestHits']) if (!p.stats[key] || typeof p.stats[key] !== 'object') p.stats[key] = {};
  if (!Array.isArray(p.history)) p.history = [];
  if (!Number.isFinite(p.xp)) p.xp = 0;
  if (!Number.isFinite(p.birthYear)) p.birthYear = null;
  if (!Array.isArray(p.news)) p.news = [];
  // Freunde: Links (gesichert) und Namen dazu (nur auf dem Gerät); eigene Links und „für wen“
  p.friends = Array.isArray(p.friends) ? p.friends.filter((x) => typeof x === 'string') : [];
  for (const key of ['friendNames', 'shareLabels']) if (!p[key] || typeof p[key] !== 'object' || Array.isArray(p[key])) p[key] = {};
  p.lefty = !!p.lefty;
  p.number = Number.isInteger(p.number) && p.number >= 1 && p.number <= 99 ? p.number : null;
  p.kit = p.kit === 'weiss' ? 'weiss' : 'blau';
  if (!p.career || typeof p.career.stars !== 'object') p.career = { stars: {} };
  // Ältere Spielstände kannten den Rundenrekord noch nicht: aus dem Verlauf nachtragen.
  if (!p.stats.maxScore) p.stats.maxScore = Math.max(0, ...p.history.map((h) => h.s || 0));
  return p;
}

/** Datum als Text JJJJ-MM-TT in Ortszeit. */
export function dateString(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dayBefore(day) {
  const [y, m, d] = day.split('-').map(Number);
  return dateString(new Date(y, m - 1, d - 1));
}

/** Alter eines Spielers in Jahren oder null, wenn keins eingetragen ist. */
export function ageOf(p, year = new Date().getFullYear()) {
  return Number.isFinite(p.birthYear) ? Math.max(0, year - p.birthYear) : null;
}

/** Altersklasse wie im Hockey: U6, U8, … U18, danach „Erwachsene“. Ohne Alter null. */
export function ageClass(age) {
  if (age == null) return null;
  for (const limit of [6, 8, 10, 12, 14, 16, 18]) if (age < limit) return `U${limit}`;
  return 'Erwachsene';
}

/** Der Montag der Woche, in der day liegt (als Datum 'JJJJ-MM-TT'). */
export function weekStart(day = dateString()) {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return dateString(new Date(y, m - 1, d - ((date.getDay() + 6) % 7)));
}

/**
 * Was ein Spieler in der laufenden Woche (Montag bis Sonntag) geschafft hat. Jeden Montag
 * beginnt die Zählung von vorn, damit alle wieder die gleiche Chance haben.
 */
export function weekStats(p, day = dateString()) {
  const from = weekStart(day);
  const rows = p.history.filter((h) => h.d >= from && h.d <= day);
  return {
    rounds: rows.length,
    points: rows.reduce((a, h) => a + (h.x ?? h.s ?? 0), 0), // dieselben Punkte wie im Profil
    stars: rows.reduce((a, h) => a + (h.st || 0), 0),
  };
}

/** Übung des Tages: an einem Tag für alle gleich, jeden Tag eine andere. */
export function dailyGame(games, day = dateString()) {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return games[h % games.length];
}

// Abzeichen. test(p, categories) entscheidet, ob Profil p es verdient hat.
export const BADGES = [
  { id: 'first', sym: '1', name: 'Anpfiff', desc: 'Spiele deine erste Übung zu Ende.', test: (p) => p.stats.rounds >= 1 },
  // Leichte Abzeichen für den Anfang: fast jede Runde bringt am Anfang etwas Neues
  { id: 'star1', sym: '★', name: 'Erster Stern', desc: 'Hole deinen ersten Stern.', test: (p) => p.stats.stars >= 1 },
  { id: 'r3', sym: '3', name: 'Warmgespielt', desc: 'Spiele 3 Übungen zu Ende.', test: (p) => p.stats.rounds >= 3 },
  { id: 'touch100', sym: '100', name: 'Ballgefühl', desc: 'Berühre den Ball insgesamt 100-mal.', test: (p) => (p.stats.touches || 0) >= 100 },
  { id: 'mult2', sym: 'x2', name: 'Doppelpack', desc: 'Schaffe schnelle Treffer hintereinander, bis oben „x2“ steht.', test: (p) => p.stats.maxMult >= 2 },
  { id: 'stars2', sym: '★★', name: 'Doppelstern', desc: 'Hole in einer Übung zwei Sterne.', test: (p) => Object.values(p.stats.best).some((s) => s >= 2) },
  { id: 'r5', sym: '5', name: 'Am Ball', desc: 'Spiele 5 Übungen zu Ende.', test: (p) => p.stats.rounds >= 5 },
  { id: 'variety3', sym: '3×', name: 'Entdecker', desc: 'Spiele an einem Tag drei verschiedene Übungen.', test: (p) => mostGamesOnOneDay(p) >= 3 },
  { id: 'score500', sym: '500', name: 'Punktesammler', desc: 'Hole in einer einzigen Übung 500 Punkte.', test: (p) => p.stats.maxScore >= 500 },
  { id: 'medium', sym: 'M', name: 'Mutig', desc: 'Spiele eine Übung auf der Stufe „Mittel“ oder „Schwer“ zu Ende.', test: (p) => p.history.some((h) => h.l >= 2) },
  { id: 'speed5', sym: '5km', name: 'Losflitzer', desc: 'Bring den Ball auf 5 km/h.', test: (p) => (p.stats.topSpeed || 0) >= 5 },
  { id: 'stars10', sym: '10★', name: 'Zehn Sterne', desc: 'Sammle insgesamt 10 Sterne.', test: (p) => p.stats.stars >= 10 },
  { id: 'minutes10', sym: '10′', name: 'Zehn Minuten', desc: 'Trainiere insgesamt zehn Minuten.', test: (p) => minutes(p) >= 10 },
  { id: 'days2', sym: '2T', name: 'Wiederkommer', desc: 'Trainiere an zwei Tagen hintereinander.', test: (p) => p.days.streak >= 2 },
  { id: 'cats', sym: '5', name: 'Allrounder', desc: 'Spiele aus jedem Schwerpunkt mindestens eine Übung.', test: (p, cats) => cats.every((c) => c.games.some((g) => p.stats.played[g.id])) },
  { id: 'touch1000', sym: '1k', name: 'Ballzauberer', desc: 'Berühre den Ball insgesamt 1.000-mal.', test: (p) => (p.stats.touches || 0) >= 1000 },
  { id: 'r10', sym: '10', name: 'Fleißig', desc: 'Spiele 10 Übungen zu Ende.', test: (p) => p.stats.rounds >= 10 },
  { id: 'r50', sym: '50', name: 'Dauerbrenner', desc: 'Spiele 50 Übungen zu Ende.', test: (p) => p.stats.rounds >= 50 },
  { id: 'r200', sym: '200', name: 'Unermüdlich', desc: 'Spiele 200 Übungen zu Ende.', test: (p) => p.stats.rounds >= 200 },
  { id: 'star3', sym: '★', name: 'Volltreffer', desc: 'Hole in einer Übung alle drei Sterne.', test: (p) => Object.values(p.stats.best).some((s) => s >= 3) },
  { id: 'stars25', sym: '25★', name: 'Sternensammler', desc: 'Sammle insgesamt 25 Sterne.', test: (p) => p.stats.stars >= 25 },
  { id: 'stars100', sym: '100★', name: 'Sternenhimmel', desc: 'Sammle insgesamt 100 Sterne.', test: (p) => p.stats.stars >= 100 },
  { id: 'mult4', sym: 'x4', name: 'Serienheld', desc: 'Schaffe zehn schnelle Treffer hintereinander, bis oben „x4“ steht.', test: (p) => p.stats.maxMult >= 4 },
  { id: 'all', sym: 'Alle', name: 'Alleskönner', desc: 'Spiele jede Übung mindestens einmal.', test: (p, cats) => cats.every((c) => c.games.every((g) => p.stats.played[g.id])) },
  ...[['treffen', 'Treffen'], ['fuehren', 'Führen'], ['wechsel', 'Wechsel'], ['stoppen', 'Stoppen'], ['tricks', 'Tricks']].map(([id, label]) => ({
    id: `cat_${id}`, sym: label[0], name: `${label}-Meister`, desc: `Hole in jeder Übung des Schwerpunkts „${label}“ mindestens zwei Sterne.`,
    test: (p, cats) => cats.find((c) => c.id === id)?.games.every((g) => (p.stats.best[g.id] || 0) >= 2) ?? false,
  })),
  { id: 'hard', sym: '!!!', name: 'Harter Brocken', desc: 'Hole drei Sterne in einer Übung auf der Stufe „Schwer“.', test: (p) => p.stats.hard3 },
  { id: 'flawless', sym: '♥', name: 'Unberührbar', desc: 'Beende „Ausweichen“, „Fangen“ oder „Stopp“ mit allen drei Herzen.', test: (p) => p.stats.flawless >= 1 },
  { id: 's_short', sym: 'K', name: 'Aufgewärmt', desc: 'Spiele ein Training „Kurz“ bis zum Ende durch.', test: (p) => p.stats.sessions.short >= 1 },
  { id: 's_medium', sym: 'M', name: 'Durchgezogen', desc: 'Spiele ein Training „Mittel“ bis zum Ende durch.', test: (p) => p.stats.sessions.medium >= 1 },
  { id: 's_full', sym: 'XL', name: 'Marathon', desc: 'Spiele ein Training „Komplett“ mit allen Übungen durch.', test: (p) => p.stats.sessions.full >= 1 },
  { id: 'days3', sym: '3T', name: 'Dranbleiber', desc: 'Trainiere an drei Tagen hintereinander.', test: (p) => p.days.streak >= 3 },
  { id: 'days7', sym: '7T', name: 'Wochenheld', desc: 'Trainiere an sieben Tagen hintereinander.', test: (p) => p.days.streak >= 7 },
  { id: 'daily', sym: '☀', name: 'Tagesheld', desc: 'Spiele an fünf verschiedenen Tagen die Übung unter „Heute“.', test: (p) => p.stats.dailyCount >= 5 },
  { id: 'duel', sym: 'VS', name: 'Duellant', desc: 'Gewinne ein Duell gegen einen anderen Spieler.', test: (p) => p.stats.duelWins >= 1 },
  { id: 'rank', sym: '▲', name: 'Aufsteiger', desc: 'Sammle 18.000 Punkte und erreiche den Rang „Techniker“.', test: (p) => rankOf(p.xp).index >= 3 },
  // Zweite Albumhälfte: für alle, die länger dabei sind
  { id: 'stars250', sym: '250★', name: 'Galaxie', desc: 'Sammle insgesamt 250 Sterne.', test: (p) => p.stats.stars >= 250 },
  { id: 'all3', sym: '★★★', name: 'Perfektionist', desc: 'Hole in jeder Übung alle drei Sterne.', test: (p, cats) => cats.every((c) => c.games.every((g) => (p.stats.best[g.id] || 0) >= 3)) },
  { id: 'hardall', sym: 'Alle!', name: 'Furchtlos', desc: 'Spiele jede Übung einmal auf der Stufe „Schwer“ zu Ende.', test: (p, cats) => cats.every((c) => c.games.every((g) => p.stats.hardPlayed[g.id])) },
  { id: 'score1500', sym: '1,5k', name: 'Punktejäger', desc: 'Hole in einer einzigen Übung 1.500 Punkte.', test: (p) => p.stats.maxScore >= 1500 },
  { id: 'score2500', sym: '2,5k', name: 'Rekordjäger', desc: 'Hole in einer einzigen Übung 2.500 Punkte.', test: (p) => p.stats.maxScore >= 2500 },
  { id: 'variety', sym: '5×', name: 'Vielseitig', desc: 'Spiele an einem Tag fünf verschiedene Übungen.', test: (p) => mostGamesOnOneDay(p) >= 5 },
  { id: 'flawless5', sym: '♥♥', name: 'Eisern', desc: 'Beende fünfmal „Ausweichen“, „Fangen“ oder „Stopp“ mit allen drei Herzen.', test: (p) => p.stats.flawless >= 5 },
  { id: 'train10', sym: 'T10', name: 'Trainingsfleiß', desc: 'Spiele zehn Trainings bis zum Ende durch.', test: (p) => trainings(p) >= 10 },
  { id: 'custom', sym: '✎', name: 'Eigener Plan', desc: 'Stelle in der Einrichtung ein eigenes Training zusammen und spiele es durch.', test: (p) => (p.stats.sessions.custom || 0) >= 1 },
  { id: 'days14', sym: '14T', name: 'Zwei Wochen', desc: 'Trainiere an 14 Tagen hintereinander.', test: (p) => p.days.streak >= 14 },
  { id: 'days30', sym: '30T', name: 'Monatsheld', desc: 'Trainiere an 30 Tagen hintereinander.', test: (p) => p.days.streak >= 30 },
  { id: 'daily15', sym: '☀☀', name: 'Sonnenkind', desc: 'Spiele an 15 verschiedenen Tagen die Übung unter „Heute“.', test: (p) => p.stats.dailyCount >= 15 },
  { id: 'duel5', sym: 'VS5', name: 'Duellkönig', desc: 'Gewinne fünf Duelle.', test: (p) => p.stats.duelWins >= 5 },
  { id: 'xp100k', sym: '100k', name: 'Hunderttausend', desc: 'Sammle insgesamt 100.000 Punkte und erreiche den Rang „Profi“.', test: (p) => p.xp >= 100000 },
  { id: 'legend', sym: '♛', name: 'Legende', desc: 'Sammle 160.000 Punkte und erreiche den Rang „Legende“.', test: (p) => p.xp >= 160000 },
  { id: 'president', sym: '1M', name: 'Clubpräsident', desc: 'Sammle eine Million Punkte und werde Clubpräsident, der höchste Rang.', test: (p) => p.xp >= 1000000 },
  { id: 'speed10', sym: '10km', name: 'Flitzer', desc: 'Bring den Ball auf 10 km/h – die App misst bei jeder Übung den schnellsten Ball.', test: (p) => (p.stats.topSpeed || 0) >= 10 },
  { id: 'speed18', sym: '18km', name: 'Rakete', desc: 'Bring den Ball auf 18 km/h.', test: (p) => (p.stats.topSpeed || 0) >= 18 },
  { id: 'career10', sym: 'K10', name: 'Inselkönig', desc: 'Schaffe in der Karriere die ersten 10 Stationen.', test: (p) => careerDone(p) >= 10 },
  { id: 'career30', sym: 'K30', name: 'Gipfelstürmer', desc: 'Schaffe alle 30 Stationen der Karriere.', test: (p) => careerDone(p) >= 30 },
  { id: 'chest1', sym: '▣', name: 'Schatzsucher', desc: 'Öffne deine erste Schatzkiste auf der Schatzsuche.', test: (p) => (p.stats.chests || 0) >= 1 },
  { id: 'chest10', sym: '▣10', name: 'Schatzmeister', desc: 'Öffne zehn Schatzkisten.', test: (p) => (p.stats.chests || 0) >= 10 },
  { id: 'collector', sym: '30', name: 'Sammler', desc: 'Hole 30 andere Abzeichen.', test: (p) => Object.keys(p.badges).filter((id) => id !== 'collector').length >= 30 },
];

/**
 * Für jede Übung ein eigenes Abzeichen beim ersten Stern („Slalom-Stern“). Die Übungen kennt erst die
 * App, deshalb hängt sie diese Abzeichen beim Start an (einmal, auch wenn mehrfach aufgerufen).
 */
export function gameStarBadge(game) {
  return {
    id: `g_${game.id}`, sym: '★', name: `${game.name}-Stern`, desc: `Hole deinen ersten Stern in „${game.name}“.`,
    game: game.id, test: (p) => (p.stats.best[game.id] || 0) >= 1,
  };
}
export function addGameBadges(categories) {
  const at = BADGES.findIndex((b) => b.id === 'r10'); // gleich hinter den leichten Abzeichen
  const fresh = categories.flatMap((c) => c.games).filter((g) => !BADGES.some((b) => b.id === `g_${g.id}`)).map(gameStarBadge);
  BADGES.splice(at < 0 ? BADGES.length : at, 0, ...fresh);
}

/** Wie viele Karriere-Stationen am Stück geschafft sind (das Ziel steht in career.js; hier reicht der Zähler). */
const careerDone = (p) => p.career?.done ?? 0;

/** Trainierte Minuten (aus dem Verlauf). */
const minutes = (p) => (p.history.reduce((sum, h) => sum + (h.t || 0), 0) + (p.stats?.freeSeconds || 0)) / 60;

const trainings = (p) => Object.values(p.stats.sessions).reduce((a, b) => a + b, 0);

/** Wie viele verschiedene Übungen an einem einzigen Tag gespielt wurden (höchster Wert im Verlauf). */
function mostGamesOnOneDay(p) {
  const days = {};
  for (const h of p.history) (days[h.d] ??= new Set()).add(h.g);
  return Math.max(0, ...Object.values(days).map((s) => s.size));
}

// Bei zählbaren Abzeichen: wie weit man schon ist, als [geschafft, nötig].
const PROGRESS = {
  r3: (p) => [p.stats.rounds, 3],
  r5: (p) => [p.stats.rounds, 5],
  touch100: (p) => [p.stats.touches || 0, 100],
  touch1000: (p) => [p.stats.touches || 0, 1000],
  stars10: (p) => [p.stats.stars, 10],
  variety3: (p) => [mostGamesOnOneDay(p), 3],
  minutes10: (p) => [Math.floor(minutes(p)), 10],
  days2: (p) => [p.days.streak, 2],
  cats: (p, cats) => [cats.filter((c) => c.games.some((g) => p.stats.played[g.id])).length, cats.length],
  r10: (p) => [p.stats.rounds, 10],
  r50: (p) => [p.stats.rounds, 50],
  r200: (p) => [p.stats.rounds, 200],
  stars25: (p) => [p.stats.stars, 25],
  stars100: (p) => [p.stats.stars, 100],
  all: (p, cats) => [cats.reduce((n, c) => n + c.games.filter((g) => p.stats.played[g.id]).length, 0), cats.reduce((n, c) => n + c.games.length, 0)],
  days3: (p) => [p.days.streak, 3],
  days7: (p) => [p.days.streak, 7],
  daily: (p) => [p.stats.dailyCount, 5],
  rank: (p) => [p.xp, RANKS[3].xp],
  stars250: (p) => [p.stats.stars, 250],
  all3: (p, cats) => [cats.reduce((n, c) => n + c.games.filter((g) => (p.stats.best[g.id] || 0) >= 3).length, 0), cats.reduce((n, c) => n + c.games.length, 0)],
  hardall: (p, cats) => [cats.reduce((n, c) => n + c.games.filter((g) => p.stats.hardPlayed[g.id]).length, 0), cats.reduce((n, c) => n + c.games.length, 0)],
  score1500: (p) => [p.stats.maxScore, 1500],
  score2500: (p) => [p.stats.maxScore, 2500],
  variety: (p) => [mostGamesOnOneDay(p), 5],
  flawless5: (p) => [p.stats.flawless, 5],
  train10: (p) => [trainings(p), 10],
  days14: (p) => [p.days.streak, 14],
  days30: (p) => [p.days.streak, 30],
  daily15: (p) => [p.stats.dailyCount, 15],
  duel5: (p) => [p.stats.duelWins, 5],
  xp100k: (p) => [p.xp, 100000],
  legend: (p) => [p.xp, 160000],
  president: (p) => [p.xp, 1000000],
  speed10: (p) => [Math.floor(p.stats.topSpeed || 0), 10],
  speed18: (p) => [Math.floor(p.stats.topSpeed || 0), 18],
  career10: (p) => [Math.min(10, careerDone(p)), 10],
  career30: (p) => [careerDone(p), 30],
  chest10: (p) => [p.stats.chests || 0, 10],
  collector: (p) => [Object.keys(p.badges).filter((id) => id !== 'collector').length, 30],
};

/** Fortschritt zu einem Abzeichen als [geschafft, nötig] oder null, wenn es nichts zu zählen gibt. */
export function badgeProgress(badge, p, categories) {
  const cat = /^cat_(.+)$/.exec(badge.id);
  if (cat) {
    const games = categories.find((c) => c.id === cat[1])?.games ?? [];
    return [games.filter((g) => (p.stats.best[g.id] || 0) >= 2).length, games.length];
  }
  const f = PROGRESS[badge.id];
  if (!f) return null;
  const [have, need] = f(p, categories);
  return [Math.min(have, need), need];
}

/** Vergibt alle neu verdienten Abzeichen und liefert sie zurück. */
export function awardBadges(p, categories, day = dateString()) {
  const fresh = BADGES.filter((b) => !p.badges[b.id] && b.test(p, categories));
  for (const b of fresh) p.badges[b.id] = day;
  return fresh;
}

/**
 * Verbucht eine gespielte Runde. r = { gameId, level, score, stars, maxMult, lives, livesLeft, daily, counts }
 * daily: Es war die Übung des Tages. counts: zählt als eigene Übung (das Finale im Training nicht).
 * Liefert, was es dafür gab: { xp, dailyBonus, rankUp, badges }.
 */
export function recordRound(p, r, categories, day = dateString(), rnd = Math.random) {
  const before = rankOf(p.xp).index;
  const dailyBonus = !!r.daily && p.daily !== day;
  const xp = Math.max(0, Math.round(r.score)) * (dailyBonus ? 2 : 1);
  p.xp += xp;
  if (dailyBonus) { p.daily = day; p.stats.dailyCount++; }

  if (p.days.last !== day) {
    p.days.streak = p.days.last === dayBefore(day) ? p.days.streak + 1 : 1;
    p.days.last = day;
  }
  const s = p.stats;
  s.maxMult = Math.max(s.maxMult, r.maxMult || 1);
  s.topSpeed = Math.max(s.topSpeed || 0, Math.round((r.topSpeed || 0) * 10) / 10);
  if (r.counts !== false) {
    s.rounds++;
    s.stars += r.stars;
    s.played[r.gameId] = (s.played[r.gameId] || 0) + 1;
    s.best[r.gameId] = Math.max(s.best[r.gameId] || 0, r.stars);
    if (r.level === 3 && r.stars >= 3) s.hard3 = true;
    if (r.level === 3) s.hardPlayed[r.gameId] = 1;
    s.maxScore = Math.max(s.maxScore, Math.round(r.score));
    if (r.lives && r.livesLeft === r.lives) s.flawless++;
    const n = Math.max(0, Math.round(r.hits || 0));
    s.hits = (s.hits || 0) + n;
    if (n > (s.bestHits[`${r.gameId}:${r.level}`] || 0)) s.bestHits[`${r.gameId}:${r.level}`] = n;
    const t = Math.max(0, Math.round(r.seconds || 0));
    const b = Math.max(0, Math.round(r.touches || 0)); // Ballkontakte
    s.touches = (s.touches || 0) + b;
    // x = Punkte, die es fürs Profil gab (mit Bonus der Übung des Tages und Schatzkiste)
    p.history.push({ d: day, g: r.gameId, l: r.level, s: Math.round(r.score), x: xp, st: r.stars, n, ...(t ? { t } : {}), ...(b ? { b } : {}) });
    if (p.history.length > 400) p.history.splice(0, p.history.length - 400);
  }
  // Schatzsuche: erledigte Aufgaben melden, an den Kisten gibt es Fundstücke
  const quest = r.counts !== false ? advanceMissions(p, r, categories, day, rnd) : { done: [], jokers: [], chest: null, joker: false };
  if (quest.chest) {
    p.xp += quest.chest.xp;
    const last = p.history[p.history.length - 1];
    if (last) last.x = (last.x ?? last.s ?? 0) + quest.chest.xp;
  }
  return {
    xp, dailyBonus, missions: quest.done, jokers: quest.jokers, joker: quest.joker, chest: quest.chest,
    rankUp: rankOf(p.xp).index > before, badges: awardBadges(p, categories, day),
  };
}

/** Verbucht ein beendetes Training ('short', 'medium', 'full', 'custom') oder einen Duellsieg ('duel'). */
export function recordEvent(p, kind, categories, day = dateString()) {
  if (kind === 'duel') p.stats.duelWins++;
  else p.stats.sessions[kind] = (p.stats.sessions[kind] || 0) + 1;
  return awardBadges(p, categories, day);
}

/**
 * Freies Spiel (ohne Punkte, Herzen und Zeit): keine Runde, aber der Tag zählt als Trainingstag
 * (Serie „Tage in Folge“) und die Zeit zählt bei den Minuten mit. p.free hält Sekunden je Tag.
 */
export function recordFree(p, seconds, touches, categories, day = dateString()) {
  const t = Math.max(0, Math.round(seconds || 0));
  if (t < 10) return [];
  p.free ??= {};
  p.free[day] = (p.free[day] || 0) + t;
  // nur die letzten 120 Tage aufheben, die Summe davor bleibt in stats.freeSeconds
  const keys = Object.keys(p.free).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 120))) delete p.free[k];
  p.stats.freeSeconds = (p.stats.freeSeconds || 0) + t;
  p.stats.touches = (p.stats.touches || 0) + Math.max(0, Math.round(touches || 0));
  if (p.days.last !== day) {
    p.days.streak = p.days.last === dayBefore(day) ? p.days.streak + 1 : 1;
    p.days.last = day;
  }
  return awardBadges(p, categories, day);
}

/**
 * Wie oft jeder Schwerpunkt in den letzten `days` Tagen gespielt wurde (ohne „Zu zweit“ und Finale).
 * Liefert [{ cat, rounds }] vom am wenigsten zum am meisten gespielten.
 */
export function categoryUse(p, categories, today = dateString(), days = 14) {
  const from = new Date(`${today}T12:00:00`); from.setDate(from.getDate() - (days - 1));
  const start = dateString(from);
  const recent = (p.history ?? []).filter((h) => h.d >= start && h.d <= today);
  return categories
    .filter((c) => c.id !== 'zuzweit' && c.games.some((g) => !g.pair && !g.finale))
    .map((c, i) => ({ cat: c, i, rounds: recent.filter((h) => c.games.some((g) => g.id === h.g)).length }))
    .sort((a, b) => a.rounds - b.rounds || a.i - b.i);
}

/**
 * Wochenbericht für Eltern: die letzten sieben Tage gegen die sieben davor, stärkster und
 * vernachlässigter Schwerpunkt und ein Tipp für die nächste Woche. Bleibt auf dem Gerät.
 */
export function weekReport(p, categories, today = dateString()) {
  const shift = (n) => { const d = new Date(`${today}T12:00:00`); d.setDate(d.getDate() - n); return dateString(d); };
  const span = (from, to) => {
    const rows = (p.history ?? []).filter((h) => h.d >= from && h.d <= to);
    const free = Object.entries(p.free ?? {}).filter(([d]) => d >= from && d <= to);
    const days = new Set([...rows.map((h) => h.d), ...free.map(([d]) => d)]);
    const seconds = rows.reduce((n, h) => n + (h.t || 60), 0) + free.reduce((n, [, t]) => n + t, 0);
    return { days: days.size, rounds: rows.length, minutes: Math.round(seconds / 60), stars: rows.reduce((n, h) => n + (h.st || 0), 0), points: rows.reduce((n, h) => n + (h.s || 0), 0) };
  };
  const now = span(shift(6), today), before = span(shift(13), shift(7));
  const use = categoryUse(p, categories, today, 7);
  const played = use.filter((u) => u.rounds > 0);
  const strong = played.length ? played[played.length - 1].cat : null;
  const weak = use.length ? use[0].cat : null;
  const game = weak?.games.find((g) => !g.pair && !g.finale) ?? null;
  let tip;
  if (!now.days) tip = 'Diese Woche noch nicht gespielt. Schon zehn Minuten an zwei Tagen bringen viel.';
  else if (now.days < 3) tip = 'Gut angefangen! Drei kurze Trainingstage pro Woche bringen mehr als ein langer.';
  else if (weak && weak !== strong) tip = `Nächste Woche öfter „${weak.name}“ spielen${game ? `, zum Beispiel „${game.name}“` : ''}.`;
  else tip = 'Super ausgewogen! Probiert als Nächstes eine schwerere Stufe.';
  return { now, before, strong, weak: weak && weak !== strong ? weak : null, tip };
}

/** Verlauf je Übung: Runden, Bestwert, Schnitt der letzten fünf und Tendenz gegenüber den fünf davor. */
export function summarize(p, games) {
  return games.map((game) => {
    const scores = p.history.filter((h) => h.g === game.id).map((h) => h.s);
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const recent = avg(scores.slice(-5));
    const earlier = avg(scores.slice(-10, -5));
    return {
      game,
      rounds: scores.length,
      best: scores.length ? Math.max(...scores) : null,
      recent: recent == null ? null : Math.round(recent),
      trend: recent == null || earlier == null ? 0 : recent > earlier * 1.08 ? 1 : recent < earlier * 0.92 ? -1 : 0,
    };
  });
}

/**
 * Volle Auswertung eines Spielers für die Einrichtung: an welchen Tagen gespielt wurde, Kennzahlen
 * über alles und je Übung der Verlauf (Runden mit Datum, Punkten, Sternen und Aktionen).
 * „Aktionen“ sind die gezählten Wechsel, Treffer oder Kontakte einer Runde (erst seit Fassung 115
 * gespeichert, ältere Runden haben keine). today als Text JJJJ-MM-TT.
 */
export function analyze(p, games, today = dateString()) {
  const history = p.history ?? [];
  // Spielzeit einer Runde: gemessen (ab Fassung 116), sonst die übliche Länge der Übung
  const length = Object.fromEntries(games.map((g) => [g.id, g.duration ?? 60]));
  const secondsOf = (h) => h.t || length[h.g] || 60;
  const days = {};
  for (const h of history) {
    const d = (days[h.d] ??= { rounds: 0, points: 0, stars: 0, hits: 0, seconds: 0 });
    d.rounds++; d.points += h.s || 0; d.stars += h.st || 0; d.hits += h.n || 0; d.seconds += secondsOf(h);
  }
  // freies Spiel: ein Trainingstag ohne Runde, nur Zeit
  for (const [day, t] of Object.entries(p.free ?? {})) {
    const d = (days[day] ??= { rounds: 0, points: 0, stars: 0, hits: 0, seconds: 0 });
    d.seconds += t; d.free = (d.free || 0) + t;
  }
  for (const d of Object.values(days)) { d.avg = d.rounds ? Math.round(d.points / d.rounds) : 0; d.minutes = Math.round(d.seconds / 60); }
  const dates = Object.keys(days).sort();
  // Kalender: die letzten zwölf Wochen, jede Woche von Montag bis Sonntag
  const end = new Date(`${today}T12:00:00`);
  const monday = new Date(end); monday.setDate(end.getDate() - ((end.getDay() + 6) % 7) - 11 * 7);
  const weeks = [];
  for (let w = 0; w < 12; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(monday); date.setDate(monday.getDate() + w * 7 + d);
      const key = dateString(date);
      week.push({ date: key, future: key > today, ...(days[key] ?? { rounds: 0, points: 0, stars: 0, hits: 0, seconds: 0, minutes: 0, avg: 0 }) });
    }
    weeks.push(week);
  }
  const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
  const perGame = games.map((game) => {
    const rounds = history.filter((h) => h.g === game.id);
    const scores = rounds.map((h) => h.s || 0);
    const counted = rounds.filter((h) => h.n > 0).map((h) => h.n);
    const first = avg(scores.slice(0, 5)), recent = avg(scores.slice(-5));
    return {
      game, rounds,
      best: scores.length ? Math.max(...scores) : null,
      first, recent,
      // Verbesserung: Schnitt der letzten fünf gegenüber den ersten fünf Runden, in Prozent
      gain: rounds.length >= 6 && first ? Math.round(((recent - first) / first) * 100) : null,
      bestHits: counted.length ? Math.max(...counted) : null,
      avgHits: avg(counted.slice(-5)),
      lastDay: rounds.length ? rounds[rounds.length - 1].d : null,
    };
  }).filter((g) => g.rounds.length);
  return {
    days, weeks, perGame,
    totals: {
      days: dates.length,
      firstDay: dates[0] ?? null,
      lastDay: dates[dates.length - 1] ?? null,
      rounds: history.length,
      points: history.reduce((n, h) => n + (h.s || 0), 0),
      stars: history.reduce((n, h) => n + (h.st || 0), 0),
      hits: history.reduce((n, h) => n + (h.n || 0), 0),
      touches: p.stats?.touches || history.reduce((n, h) => n + (h.b || 0), 0),
      minutes: Math.round((history.reduce((n, h) => n + secondsOf(h), 0) + (p.stats?.freeSeconds || 0)) / 60),
      avgScore: history.length ? Math.round(history.reduce((n, h) => n + (h.s || 0), 0) / history.length) : 0,
      streak: p.days?.streak ?? 0,
      topSpeed: p.stats?.topSpeed ?? 0,
      maxMult: p.stats?.maxMult ?? 0,
    },
  };
}

/**
 * Was an einem Tag los war (für die Tagesansicht der Auswertung): alle Runden der Reihe nach mit Rekorden
 * und erstem Mal, je Übung eine Zusammenfassung, Abzeichen des Tages und der Vergleich mit dem Schnitt
 * der (bis zu) fünf Trainingstage davor. day als Text JJJJ-MM-TT. Ohne Runden an dem Tag: rounds leer.
 */
export function dayReport(p, games, day) {
  const history = p.history ?? [];
  const byId = Object.fromEntries(games.map((g) => [g.id, g]));
  const secondsOf = (h) => h.t || byId[h.g]?.duration || 60;
  // Bestwerte vor jeder Runde (je Übung und Stufe), damit Rekorde erkannt werden
  const best = {}, seenGame = {}, sums = {};
  const rounds = [];
  for (const h of history) {
    const key = `${h.g}:${h.l}`;
    const prevBest = best[key] ?? null;
    const prevAvg = sums[h.g] ? Math.round(sums[h.g].s / sums[h.g].n) : null;
    if (h.d === day) {
      rounds.push({
        i: rounds.length + 1, game: byId[h.g] ?? null, id: h.g, name: byId[h.g]?.name ?? h.g, level: h.l,
        score: h.s || 0, stars: h.st || 0, hits: h.n || 0, touches: h.b || 0, seconds: secondsOf(h),
        prevBest, record: prevBest != null && (h.s || 0) > prevBest, first: !seenGame[h.g],
        // gegenüber dem Schnitt aller früheren Runden dieser Übung, in Prozent
        vsAvg: prevAvg ? Math.round((((h.s || 0) - prevAvg) / prevAvg) * 100) : null,
      });
    }
    best[key] = Math.max(prevBest ?? 0, h.s || 0);
    seenGame[h.g] = true;
    (sums[h.g] ??= { s: 0, n: 0 }).s += h.s || 0;
    sums[h.g].n++;
  }
  const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
  const totalsOf = (list) => ({
    rounds: list.length,
    minutes: Math.round(sum(list, (r) => r.seconds) / 60),
    points: sum(list, (r) => r.score),
    avg: list.length ? Math.round(sum(list, (r) => r.score) / list.length) : 0,
    stars: sum(list, (r) => r.stars),
    hits: sum(list, (r) => r.hits),
    touches: sum(list, (r) => r.touches),
  });
  const totals = { ...totalsOf(rounds), records: rounds.filter((r) => r.record).length };
  // je Übung an diesem Tag
  const perGame = [];
  for (const r of rounds) {
    let g = perGame.find((x) => x.id === r.id);
    if (!g) perGame.push(g = { id: r.id, name: r.name, rounds: 0, best: 0, sum: 0, stars: 0, record: false, first: r.first });
    g.rounds++; g.best = Math.max(g.best, r.score); g.sum += r.score; g.stars = Math.max(g.stars, r.stars); g.record ||= r.record;
  }
  for (const g of perGame) { g.avg = Math.round(g.sum / g.rounds); delete g.sum; }
  // Vergleich: Schnitt je Trainingstag über die (bis zu) fünf Trainingstage davor
  const dates = [...new Set(history.map((h) => h.d))].sort();
  const before = dates.filter((d) => d < day).slice(-5);
  let compare = null;
  if (before.length) {
    const per = before.map((d) => totalsOf(history.filter((h) => h.d === d).map((h) => ({ score: h.s || 0, stars: h.st || 0, hits: h.n || 0, touches: h.b || 0, seconds: secondsOf(h) }))));
    const mean = (k) => Math.round(sum(per, (t) => t[k]) / per.length);
    compare = { days: before.length, rounds: mean('rounds'), minutes: mean('minutes'), points: mean('points'), avg: mean('avg'), stars: mean('stars'), hits: mean('hits'), touches: mean('touches') };
  }
  const badges = BADGES.filter((b) => p.badges?.[b.id] === day);
  const i = dates.indexOf(day);
  const prev = i > 0 ? dates[i - 1] : i < 0 ? dates.filter((d) => d < day).pop() ?? null : null;
  const next = i >= 0 ? dates[i + 1] ?? null : dates.find((d) => d > day) ?? null;
  return { day, rounds, perGame, totals, compare, badges, prev, next };
}

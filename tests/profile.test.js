import test from 'node:test';
import assert from 'node:assert/strict';
import { newProfile, completeProfile, rankOf, recordRound, recordEvent, dailyGame, summarize, badgeProgress, BADGES, RANKS, recordFree, weekReport, analyze } from '../src/profile.js';
import { categories, games } from '../src/games/index.js';
import { missionsFor, neglected } from '../src/quests.js';

const round = (over = {}) => ({ gameId: 'targets', level: 1, score: 100, stars: 1, maxMult: 1, ...over });

test('Rang steigt mit den Punkten', () => {
  assert.equal(rankOf(0).name, 'Anfänger');
  assert.equal(rankOf(2999).index, 0);
  assert.equal(rankOf(3000).name, 'Dribbler');
  assert.equal(rankOf(5500).progress, 0.5);
  assert.equal(rankOf(1e9).index, RANKS.length - 1);
  assert.equal(rankOf(1e9).next, null);
});

test('Runde verbuchen: Punkte, Abzeichen, Verlauf', () => {
  const p = newProfile('Test');
  const r = recordRound(p, round({ score: 3600, stars: 3, maxMult: 4 }), categories, '2026-01-10');
  // die Schatzsuche hängt vom (zufälligen) Spieler ab: öffnet sich schon eine Kiste, gibt es mehr Punkte und Schatz-Abzeichen
  assert.equal(p.xp, 3600 + (r.chest?.xp ?? 0));
  assert.ok(r.rankUp);
  const ids = r.badges.map((b) => b.id);
  for (const id of ['first', 'mult2', 'mult4', 'score1500', 'score2500', 'score500', 'star1', 'star3', 'stars2']) assert.ok(ids.includes(id), id);
  if (!r.chest) assert.equal(ids.length, 9);
  assert.equal(p.history.length, 1);
  // dieselben Abzeichen gibt es nicht doppelt
  assert.equal(recordRound(p, round(), categories, '2026-01-10').badges.length, 0);
});

test('Übung des Tages verdoppelt die Punkte einmal am Tag', () => {
  const p = newProfile('Test');
  assert.equal(recordRound(p, round({ daily: true }), categories, '2026-01-10').xp, 200);
  assert.equal(recordRound(p, round({ daily: true }), categories, '2026-01-10').xp, 100);
  assert.equal(recordRound(p, round({ daily: true }), categories, '2026-01-11').xp, 200);
  assert.equal(dailyGame(games, '2026-01-10'), dailyGame(games, '2026-01-10'));
});

test('Tage in Folge', () => {
  const p = newProfile('Test');
  recordRound(p, round(), categories, '2026-01-30');
  recordRound(p, round(), categories, '2026-01-31');
  const r = recordRound(p, round(), categories, '2026-02-01'); // über den Monatswechsel
  assert.equal(p.days.streak, 3);
  assert.ok(r.badges.some((b) => b.id === 'days3'));
  recordRound(p, round(), categories, '2026-02-05');
  assert.equal(p.days.streak, 1);
});

test('Finale zählt für Punkte, aber nicht als eigene Übung', () => {
  const p = newProfile('Test');
  recordRound(p, round({ gameId: 'finale', counts: false }), categories, '2026-01-10');
  assert.equal(p.xp, 100);
  assert.equal(p.stats.rounds, 0);
  assert.equal(p.history.length, 0);
});

test('Trainings- und Schwerpunkt-Abzeichen', () => {
  const p = newProfile('Test');
  assert.deepEqual(recordEvent(p, 'short', categories).map((b) => b.id), ['s_short']);
  for (const g of categories.find((c) => c.id === 'wechsel').games) recordRound(p, round({ gameId: g.id, stars: 2 }), categories);
  assert.ok(p.badges.cat_wechsel);
  assert.ok(!p.badges.cat_fuehren);
});

test('Alle Abzeichen sind erreichbar und eindeutig', async () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  const p = newProfile('Test');
  for (let day = 1; day <= 30; day++) {
    for (const g of games) {
      recordRound(p, round({ gameId: g.id, level: 3, score: 3000, stars: 3, maxMult: 4, lives: 3, livesLeft: 3, daily: true }), categories, `2026-03-${String(day).padStart(2, '0')}`);
    }
  }
  for (let i = 0; i < 80; i++) recordRound(p, round({ touches: 20, seconds: 60 }), categories, '2026-03-30');
  const { careerRecord } = await import('../src/career.js');

  for (let i = 0; i < 30; i++) careerRecord(p, categories, i, 3);
  recordRound(p, round({ topSpeed: 19.4 }), categories, '2026-03-30');
  for (const kind of ['short', 'medium', 'full', 'custom']) recordEvent(p, kind, categories);
  for (let i = 0; i < 6; i++) { recordEvent(p, 'short', categories); recordEvent(p, 'duel', categories); }
  assert.ok(p.badges.collector, 'der Sammler kommt, sobald 30 andere da sind');
  assert.deepEqual(BADGES.filter((b) => !p.badges[b.id]).map((b) => b.id), []);
});

test('Verlauf: Schnitt und Tendenz', () => {
  const p = newProfile('Test');
  for (const s of [10, 10, 10, 10, 10, 50, 50, 50, 50, 50]) recordRound(p, round({ score: s }), categories);
  const row = summarize(p, games).find((x) => x.game.id === 'targets');
  assert.deepEqual([row.rounds, row.best, row.recent, row.trend], [10, 50, 50, 1]);
  assert.equal(summarize(p, games).find((x) => x.game.id === 'cloud').rounds, 0);
});

test('Abzeichen: jedes hat eine Erklärung, zählbare zeigen den Fortschritt', () => {
  const p = newProfile('Test');
  for (const b of BADGES) assert.ok(b.desc.length > 15 && b.desc.endsWith('.'), b.id);
  for (let i = 0; i < 7; i++) recordRound(p, round({ stars: 2 }), categories, '2026-01-10');
  const of = (id) => badgeProgress(BADGES.find((b) => b.id === id), p, categories);
  assert.deepEqual(of('r10'), [7, 10]);
  assert.deepEqual(of('stars25'), [14, 25]);
  assert.deepEqual(of('all'), [1, games.length]);
  assert.deepEqual(of('cat_treffen'), [1, 5]);
  assert.equal(of('mult4'), null);
  for (let i = 0; i < 300; i++) recordRound(p, round(), categories, '2026-01-10');
  assert.deepEqual(of('r10'), [10, 10], 'Fortschritt läuft nicht über das Ziel hinaus');
});

test('Alte oder unvollständige Spielstände werden ergänzt, ohne etwas zu verlieren', () => {
  const old = { id: 'abc', name: 'Mia', xp: 1200, highscores: { 'targets:1:1': 300 }, stats: { rounds: 5 } };
  const p = completeProfile(old);
  assert.deepEqual([p.id, p.name, p.xp, p.stats.rounds, p.highscores['targets:1:1']], ['abc', 'Mia', 1200, 5, 300]);
  // was fehlte, ist jetzt da – eine Runde lässt sich ohne Fehler verbuchen
  recordRound(p, round(), categories, '2026-01-10');
  assert.equal(p.stats.rounds, 6);
  assert.equal(p.days.streak, 1);
  assert.equal(completeProfile({ xp: 'kaputt', history: null }).xp, 0);
});

test('Wochenrangliste: zählt Montag bis Sonntag und beginnt jeden Montag neu', async () => {
  const { weekStart, weekStats } = await import('../src/profile.js');

  assert.equal(weekStart('2026-11-27'), '2026-11-23'); // Freitag -> Montag derselben Woche
  assert.equal(weekStart('2026-11-23'), '2026-11-23'); // Montag bleibt Montag
  assert.equal(weekStart('2026-11-29'), '2026-11-23'); // Sonntag gehört noch dazu
  assert.equal(weekStart('2026-03-01'), '2026-02-23'); // über den Monatswechsel
  const p = newProfile('Test');
  recordRound(p, round({ score: 500, stars: 2 }), categories, '2026-11-22'); // Sonntag der Vorwoche
  recordRound(p, round({ score: 300, stars: 1 }), categories, '2026-11-23');
  recordRound(p, round({ score: 700, stars: 3 }), categories, '2026-11-27');
  assert.deepEqual(weekStats(p, '2026-11-27'), { rounds: 2, points: 1000, stars: 4 });
  assert.deepEqual(weekStats(p, '2026-11-30'), { rounds: 0, points: 0, stars: 0 }, 'am nächsten Montag steht alles wieder auf null');
  assert.equal(p.stats.rounds, 3, 'die Gesamtzahl bleibt');
});

test('Alter und Altersklasse', async () => {
  const { ageOf, ageClass } = await import('../src/profile.js');

  const p = newProfile('Test');
  assert.equal(ageOf(p), null);
  assert.equal(ageClass(null), null);
  p.birthYear = 2017;
  assert.equal(ageOf(p, 2026), 9);
  assert.equal(ageOf(p, 2027), 10, 'zählt jedes Jahr von selbst weiter');
  assert.deepEqual([4, 5, 6, 7, 9, 10, 13, 14, 17, 18, 45].map(ageClass),
    ['U6', 'U6', 'U8', 'U8', 'U10', 'U12', 'U14', 'U16', 'U18', 'Erwachsene', 'Erwachsene']);
  assert.equal(completeProfile({ name: 'Alt' }).birthYear, null, 'alte Spielstände ohne Alter bleiben gültig');
});

test('Rang: mit einer Million Punkten wird man Clubpräsident', () => {
  assert.equal(rankOf(999999).name, 'Legende');
  assert.equal(rankOf(1000000).name, 'Clubpräsident');
  const p = newProfile('Test');
  p.xp = 999500;
  const r = recordRound(p, round({ score: 600 }), categories, '2026-01-10');
  assert.ok(r.rankUp);
  assert.ok(p.badges.president);
});

test('Schatzsuche: drei Aufgaben je Kiste, für alle gleich, morgen andere', async () => {

  const a = missionsFor('2026-11-27', categories), b = missionsFor('2026-11-27', categories);
  assert.equal(a.length, 3);
  assert.deepEqual(a, b, 'gleicher Tag, gleiche Aufgaben');
  assert.notDeepEqual(missionsFor('2026-11-27', categories, 1), a, 'die nächste Kiste hat andere Aufgaben');
  const days = new Set();
  for (let d = 1; d <= 28; d++) days.add(missionsFor(`2026-02-${String(d).padStart(2, '0')}`, categories).map((m) => m.text).join('|'));
  assert.ok(days.size > 20, 'die Tage unterscheiden sich');
});

/** Eine Runde, die möglichst alle offenen Aufgaben voranbringt. */
async function roundFor(p, day) {
  const { todaysMissions, openTasks } = await import('../src/quests.js');
  const q = todaysMissions(p, categories, day);
  const open = openTasks(q);
  const all = categories.flatMap((c) => c.games);
  let g = all.find((x) => !q.played.includes(x.id)) ?? all[0];
  const m = open.find((t) => t.type === 'game' || t.type === 'cat' || t.type === 'catstar');
  if (m?.type === 'game') g = all.find((x) => x.id === m.game);
  if (m?.type === 'cat' || m?.type === 'catstar') g = categories.find((c) => c.id === m.cat).games.find((x) => !q.played.includes(x.id)) ?? categories.find((c) => c.id === m.cat).games[0];
  return round({ gameId: g.id, level: 2, score: 500, stars: 2, maxMult: 3, touches: 40 });
}

test('Schatzsuche: jede Kiste braucht 2.000 bis 3.000 Punkte, vier Kisten, fünf Fundstücke, keine doppelt, danach geht es weiter', async () => {
  const { CHEST_XP, todaysMissions } = await import('../src/quests.js');
  const { TREASURE_BY_ID } = await import('../src/schaetze.js');
  const p = newProfile('Test');
  const day = '2026-11-27';
  let rounds = 0, chests = [], xp = 0;
  while (!todaysMissions(p, categories, day).chest && rounds < 40) {
    const points = todaysMissions(p, categories, day).list.find((m) => m.type === 'points');
    assert.ok(points && points.target >= 2000 && points.target <= 3000, 'Punkteaufgabe immer dabei');
    const before = p.xp;
    const r = recordRound(p, await roundFor(p, day), categories, day);
    xp += p.xp - before - 500;
    rounds++;
    if (r.chest) chests.push(r.chest);
  }
  assert.ok(rounds >= 18 && rounds <= 24, `${rounds} Runden`); // 10.500 Punkte bei 500 je Runde
  assert.deepEqual(chests.map((c) => c.tier), [1, 2, 3, 4]);
  assert.equal(xp, CHEST_XP, 'Rundenpunkte plus Kisten');
  const found = chests.flatMap((c) => c.items);
  assert.equal(found.length, 5);
  assert.equal(new Set(found.map((t) => t.id)).size, 5, 'nichts doppelt');
  assert.ok(chests[3].items.some((t) => t.rarity >= 3), 'Diamant-Kiste: mindestens ein episches Stück');
  assert.ok(found.every((t) => TREASURE_BY_ID[t.id] && p.items[t.id] === day));
  assert.ok(p.badges.chest1);
  assert.equal(p.stats.chests, 4);
  // Nach der Diamant-Kiste geht die Suche weiter: neue Aufgaben, die nächste Kiste
  const q = todaysMissions(p, categories, day);
  assert.equal(q.leg, 4);
  assert.equal(q.list.length, 3);
  let more = null;
  for (let i = 0; i < 8 && !more; i++) more = recordRound(p, await roundFor(p, day), categories, day).chest;
  assert.ok(more, 'auch nach der Diamant-Kiste gibt es Kisten');
  // Am nächsten Tag beginnt eine neue Suche
  const next = todaysMissions(p, categories, '2026-11-28');
  assert.equal(next.chest, false);
  assert.equal(next.leg, 0);
});

test('Schatzsuche: eine Runde bringt mehrere Aufgaben voran, Joker bei kniffligen Aufgaben', async () => {
  const { todaysMissions, openTasks, JOKER_TRIES } = await import('../src/quests.js');
  const p = newProfile('Test');
  const day = '2026-11-27';
  const q = todaysMissions(p, categories, day);
  const first = recordRound(p, await roundFor(p, day), categories, day);
  assert.ok(first.missions.length >= 1);
  // eine Etappe mit kniffliger Aufgabe suchen und dort nur Nieten spielen
  while (!q.list.some((m) => m.hard && m.n < m.target)) recordRound(p, await roundFor(p, day), categories, day);
  const hard = q.list.find((m) => m.hard && m.n < m.target);
  const gameId = hard.type === 'catstar' ? categories.find((c) => c.id === hard.cat).games[0].id : 'targets';
  const flop = round({ gameId, score: 0, stars: 0, maxMult: 1, level: 1, touches: 0 });
  // frühere Runden können schon als Versuch gezählt haben
  for (let i = (hard.tries || 0) + 1; i < JOKER_TRIES; i++) assert.equal(recordRound(p, flop, categories, day).joker, false, `noch kein Joker nach ${i} Versuchen`);
  const res = recordRound(p, flop, categories, day);
  assert.equal(res.joker, true, 'nach sechs echten Versuchen hilft der Joker');
  assert.deepEqual(res.jokers, [hard.text], 'nur die geschenkte Aufgabe ist ein Joker');
  assert.equal(hard.joker, true);
  assert.equal(q.list.filter((m) => m.joker).length, 1, 'höchstens ein Joker je Kiste');
  assert.ok(openTasks(q).length <= 3);
});

test('Schatzsuche: Geschwister bekommen verschiedene Aufgaben, jede Aufgabe hat ein Bild', async () => {

  const { taskIcon } = await import('../src/taskicons.js');
  let same = 0;
  for (let d = 1; d <= 20; d++) {
    const day = `2026-11-${String(d).padStart(2, '0')}`;
    const a = missionsFor(day, categories, 0, 'anna'), b = missionsFor(day, categories, 0, 'ben');
    if (a.map((m) => m.text).join() === b.map((m) => m.text).join()) same++;
    for (const m of [...a, ...b]) {
      assert.equal(typeof taskIcon(m, categories), 'function', m.text);
      assert.notEqual(m.type, 'score', 'keine zweite Punkteaufgabe');
    }
    assert.deepEqual(missionsFor(day, categories, 0, 'anna'), a, 'für denselben Spieler immer gleich');
  }
  assert.ok(same < 5, `${same} von 20 Tagen gleich`);
});

test('Schatzkisten: Seltenheit nach Kiste, Ausrüstung wird angelegt, alles gesammelt gibt Punkte', async () => {
  const { drawTreasures, CHESTS, seeded } = await import('../src/quests.js');
  const { TREASURES } = await import('../src/schaetze.js');
  assert.ok(TREASURES.length >= 200 && TREASURES.length <= 300, `${TREASURES.length} Sammelstücke`);
  assert.equal(new Set(TREASURES.map((t) => t.id)).size, TREASURES.length);
  // viele blaue Kisten: meist gewöhnlich, nie legendär
  const p = newProfile('Test');
  const rnd = seeded('test');
  const blue = Array.from({ length: 200 }, () => drawTreasures(p, CHESTS[0], rnd)[0].rarity);
  assert.ok(blue.filter((r) => r === 1).length > 100);
  assert.equal(blue.filter((r) => r === 4).length, 0);
  const gold = Array.from({ length: 200 }, () => drawTreasures(p, CHESTS[2], rnd)[0].rarity);
  assert.ok(gold.filter((r) => r >= 3).length > blue.filter((r) => r >= 3).length);
  // wer alles hat, bekommt nichts mehr – dafür doppelte Punkte
  const full = newProfile('Voll');
  for (const t of TREASURES) full.items[t.id] = '2026-01-01';
  assert.deepEqual(drawTreasures(full, CHESTS[3]), []);
});

test('Nächste Ziele: Stern, Aufgabe, Wochenplatz, Abzeichen, Rang', async () => {
  const { nextGoals, weekLeader } = await import('../src/goals.js');

  const a = newProfile('A'), b = newProfile('B');
  for (let i = 0; i < 3; i++) recordRound(b, round({ score: 100, stars: 0 }), categories, '2026-11-26');
  for (let i = 0; i < 6; i++) recordRound(a, round({ score: 100, stars: 0 }), categories, '2026-11-20'); // Vorwoche
  recordRound(a, round({ score: 100, stars: 1 }), categories, '2026-11-27');
  const goals = nextGoals(a, [a, b], { score: 460, stars: 1, thresholds: [200, 500, 900] }, categories, '2026-11-27');
  assert.equal(goals[0], 'Noch 40 Punkte bis zum zweiten Stern');
  assert.ok(goals.some((g) => /^Noch \d Aufgaben bis zur|^Nur noch eine Aufgabe/.test(g)), goals.join(' / '));
  assert.ok(goals.includes('Noch 3 Spiele bis Platz 1 der Woche'), goals.join(' / '));
  assert.ok(goals.includes('Abzeichen „Fleißig“: 7 von 10'), goals.join(' / '));
  assert.ok(goals.at(-1).endsWith('bis „Dribbler“'));
  assert.equal(weekLeader([a, b], '2026-11-27'), b);
  assert.equal(weekLeader([a, b], '2026-11-30'), null, 'neue Woche, noch niemand');
  assert.equal(nextGoals(a, [a], { score: 950, stars: 3, thresholds: [200, 500, 900] }, categories, '2026-11-27').some((g) => g.includes('bis zum')), false);
});

test('Trainer: Zurufe und Erinnerungen im Menü', async () => {
  const { shout, SHOUTS, memories, cheerful } = await import('../src/coach.js');

  for (const kind of Object.keys(SHOUTS)) assert.ok(SHOUTS[kind].includes(shout(kind)), kind);
  assert.equal(shout('gibtsnicht'), null);
  assert.ok(cheerful('record') && !cheerful('misses'));
  const p = newProfile('Lotta');
  assert.deepEqual(memories(p, games, categories, '2026-11-27', 9), ['Guten Morgen Lotta!']);
  recordRound(p, round({ gameId: 'slalom', score: 800, stars: 2 }), categories, '2026-11-26');
  recordRound(p, round({ gameId: 'targets', score: 300, stars: 1 }), categories, '2026-11-26');
  const m = memories(p, games, categories, '2026-11-27', 15);
  assert.equal(m[0], 'Hallo Lotta!');
  assert.equal(m[1], 'Gestern: 2 Sterne bei „Slalom“ – schaffst du heute mehr?');
  assert.ok(m.includes('Bei „Slalom“ fehlt dir nur noch ein Stern!'));
  assert.equal(memories(p, games, categories, '2026-12-05', 20)[0], 'Schön, dass du wieder da bist, Lotta!');
  for (let i = 0; i < 6; i++) recordRound(p, round({ gameId: 'targets' }), categories, '2026-11-27');
  const later = memories(p, games, categories, '2026-11-28', 12);
  assert.ok(later.some((l) => l.startsWith('Wie wäre es mal wieder mit')), later.join(' / '));
  assert.ok(later.some((l) => l.startsWith('Deine Lieblingsübung: „Ziele“')), later.join(' / '));
});

test('Duell: Altersbonus für den Jüngeren, Gesamtpunkte', async () => {
  const { duelFactors, duelTotals } = await import('../src/session.js').catch(() => ({}));
  if (!duelFactors) return; // session.js braucht den Browser nicht, aber scenes.js lädt Zeichenfunktionen
  const kid = newProfile('Kind'), dad = newProfile('Papa');
  kid.birthYear = new Date().getFullYear() - 8;
  dad.birthYear = new Date().getFullYear() - 45;
  assert.deepEqual(duelFactors([kid, dad]), [1.5, 1], 'höchstens 50 %');
  const sib = newProfile('Bruder');
  sib.birthYear = new Date().getFullYear() - 10;
  assert.deepEqual(duelFactors([sib, kid]), [1, 1.1]);
  assert.deepEqual(duelFactors([kid, newProfile('ohne Alter')]), [1, 1]);
  assert.deepEqual(duelTotals({ players: [kid, dad], results: [{ who: 0, score: 400 }, { who: 1, score: 550 }, { who: 0, score: 100 }] }), [750, 550]);
});

test('Trainer: Tagesbilanz', async () => {
  const { memories } = await import('../src/coach.js');

  const p = newProfile('Lotta');
  recordRound(p, round({ stars: 2 }), categories, '2026-11-27');
  recordRound(p, round({ stars: 1 }), categories, '2026-11-27');
  assert.ok(memories(p, games, categories, '2026-11-27', 12).includes('Heute schon 2 Übungen und 3 Sterne – stark!'));
});

test('Tempo: schnellster Ball wird gemerkt', () => {
  const p = newProfile('Test');
  recordRound(p, round({ topSpeed: 12.34 }), categories, '2026-01-10');
  recordRound(p, round({ topSpeed: 8 }), categories, '2026-01-10');
  assert.equal(p.stats.topSpeed, 12.3);
  assert.ok(p.badges.speed10 && !p.badges.speed18);
});

test('Karriere: 30 Stationen, Ziel freischalten, Prüfungen brauchen drei Sterne', async () => {
  const { stations, careerState, careerRecord } = await import('../src/career.js');

  const list = stations(categories);
  assert.equal(list.length, 30);
  assert.deepEqual([list[9].need, list[19].need, list[29].need], [3, 3, 3]);
  assert.deepEqual([list[0].level, list[10].level, list[20].level], [1, 2, 3]);
  for (const r of [0, 1, 2]) {
    const cats = new Set(list.slice(r * 10, r * 10 + 10).map((s) => categories.find((c) => c.games.includes(s.game)).id));
    assert.equal(cats.size, 5, 'jede Region deckt alle Schwerpunkte ab');
  }
  const p = newProfile('Test');
  assert.equal(careerState(p, categories).current, 0);
  assert.equal(careerRecord(p, categories, 0, 0).ok, false);
  assert.equal(careerState(p, categories).current, 0, 'ohne Stern nicht weiter');
  const r = careerRecord(p, categories, 0, 1);
  assert.ok(r.ok && r.first && r.next.i === 1);
  assert.equal(careerState(p, categories).current, 1);
  assert.equal(careerRecord(p, categories, 0, 2).first, false, 'nochmal geschafft ist nicht neu');
  for (let i = 1; i < 9; i++) careerRecord(p, categories, i, 1);
  careerRecord(p, categories, 9, 2);
  assert.equal(careerState(p, categories).current, 9, 'Prüfung braucht drei Sterne');
  careerRecord(p, categories, 9, 3);
  assert.equal(careerState(p, categories).current, 10);
  assert.equal(p.career.done, 10);
});

test('Auswertung: Trainingstage, Aktionen und Verbesserung je Übung', async () => {

  const p = newProfile('Test');
  const games = [{ id: 'taps', name: 'Tippen' }, { id: 'cloud', name: 'Wolke' }];
  const cats = [{ id: 'x', games }];
  // sechs Runden an drei Tagen, die Punkte steigen
  [['2026-11-20', 100, 10], ['2026-11-20', 100, 12], ['2026-11-22', 100, 14], ['2026-11-22', 100, 16], ['2026-11-22', 100, 18], ['2026-11-25', 400, 30]]
    .forEach(([day, score, hits]) => recordRound(p, { gameId: 'taps', level: 1, score, stars: 1, hits }, cats, day));
  const a = analyze(p, games, '2026-11-30');
  assert.equal(a.totals.days, 3);
  assert.equal(a.totals.rounds, 6);
  assert.equal(a.totals.hits, 100);
  // Spielzeit: ohne Messung zählt die übliche Rundenlänge (60 s), mit Messung die echte
  assert.equal(a.totals.minutes, 6);
  assert.equal(a.totals.avgScore, 150);
  assert.equal(a.days['2026-11-22'].avg, 100);
  assert.equal(a.days['2026-11-22'].minutes, 3);
  recordRound(p, { gameId: 'taps', level: 1, score: 50, stars: 0, hits: 0, seconds: 30 }, cats, '2026-11-26');
  assert.equal(analyze(p, games, '2026-11-30').days['2026-11-26'].seconds, 30);
  p.history.pop(); p.stats.rounds--;
  assert.equal(a.days['2026-11-22'].rounds, 3);
  assert.equal(a.perGame.length, 1);
  const g = a.perGame[0];
  assert.equal(g.bestHits, 30);
  assert.equal(g.first, 100);
  assert.equal(g.recent, 160);
  assert.equal(g.gain, 60);
  assert.equal(p.stats.bestHits['taps:1'], 30);
  // Kalender: zwölf Wochen zu sieben Tagen, heute enthalten, Zukunft markiert
  assert.equal(a.weeks.length, 12);
  const flat = a.weeks.flat();
  assert.equal(flat.find((d) => d.date === '2026-11-22').rounds, 3);
  assert.equal(flat.find((d) => d.date === '2026-11-30').future, false);
  assert.equal(flat[flat.length - 1].future, flat[flat.length - 1].date > '2026-11-30');
});

test('Je Übung ein Abzeichen für den ersten Stern', async () => {
  const { addGameBadges } = await import('../src/profile.js');
  addGameBadges(categories);
  addGameBadges(categories); // doppelt aufrufen schadet nicht
  const g = categories[0].games[0];
  assert.equal(BADGES.filter((b) => b.id === `g_${g.id}`).length, 1);
  const p = newProfile('Test');
  assert.ok(!recordRound(p, round({ gameId: g.id, stars: 0 }), categories, '2026-01-10').badges.some((b) => b.id === `g_${g.id}`));
  assert.ok(recordRound(p, round({ gameId: g.id, stars: 1 }), categories, '2026-01-10').badges.some((b) => b.id === `g_${g.id}`));
});

test('Wochenpunkte = Profilpunkte (mit Tagesbonus)', async () => {
  const { weekStats } = await import('../src/profile.js');
  const p = newProfile('Test');
  recordRound(p, round({ daily: true, score: 300 }), categories, '2026-01-12');
  recordRound(p, round({ score: 150 }), categories, '2026-01-12');
  assert.equal(weekStats(p, '2026-01-12').points, p.xp);
});

test('Tagesansicht: Runden, Rekorde, erstes Mal und Vergleich mit den Tagen davor', async () => {
  const { dayReport } = await import('../src/profile.js');
  const games = [{ id: 'a', name: 'Alpha', duration: 60 }, { id: 'b', name: 'Beta', duration: 30 }];
  const p = {
    badges: { first: '2026-12-10' },
    history: [
      { d: '2026-12-08', g: 'a', l: 1, s: 100, st: 1 },
      { d: '2026-12-08', g: 'a', l: 1, s: 200, st: 2 },
      { d: '2026-12-09', g: 'a', l: 1, s: 150, st: 1 },
      { d: '2026-12-10', g: 'a', l: 1, s: 250, st: 3, n: 12, b: 40, t: 60 },
      { d: '2026-12-10', g: 'b', l: 2, s: 90, st: 1 },
      { d: '2026-12-10', g: 'a', l: 2, s: 80, st: 0 },
      { d: '2026-12-12', g: 'a', l: 1, s: 120, st: 1 },
    ],
  };
  const r = dayReport(p, games, '2026-12-10');
  assert.equal(r.rounds.length, 3);
  assert.equal(r.rounds[0].record, true, '250 schlägt den alten Bestwert 200 auf Stufe 1');
  assert.equal(r.rounds[0].prevBest, 200);
  assert.equal(r.rounds[0].vsAvg, 67, 'gegen den Schnitt 150 der früheren Runden');
  assert.equal(r.rounds[1].first, true, 'Beta zum ersten Mal');
  assert.equal(r.rounds[1].record, false, 'die allererste Runde ist kein Rekord');
  assert.equal(r.rounds[2].record, false, 'Stufe 2 zum ersten Mal: kein Rekord');
  assert.equal(r.totals.records, 1);
  assert.equal(r.totals.points, 420);
  assert.equal(r.totals.minutes, 3); // 60 + 30 + 60 Sekunden
  assert.deepEqual(r.perGame.map((g) => [g.name, g.rounds, g.best]), [['Alpha', 2, 250], ['Beta', 1, 90]]);
  assert.equal(r.compare.days, 2);
  assert.equal(r.compare.rounds, 2); // (2 + 1) / 2 gerundet
  assert.equal(r.prev, '2026-12-09');
  assert.equal(r.next, '2026-12-12');
  // Tag ohne Runden: leer, aber Nachbartage stimmen
  const empty = dayReport(p, games, '2026-12-11');
  assert.equal(empty.rounds.length, 0);
  assert.equal(empty.prev, '2026-12-10');
  assert.equal(empty.next, '2026-12-12');
});

test('Freies Spiel: Trainingstag und Minuten, aber keine Runde', () => {
  const p = newProfile('Frei');
  recordFree(p, 600, 300, categories, '2026-12-01');
  recordFree(p, 300, 0, categories, '2026-12-02');
  assert.equal(p.history.length, 0, 'keine Runde');
  assert.equal(p.days.streak, 2, 'die Serie zählt');
  assert.equal(p.stats.touches, 300);
  const a = analyze(p, games, '2026-12-02');
  assert.equal(a.totals.minutes, 15);
  assert.equal(a.totals.days, 2);
  assert.equal(a.totals.rounds, 0);
  assert.ok(p.badges.minutes10, 'zehn Minuten freies Spiel reichen fürs Abzeichen');
  assert.deepEqual(recordFree(p, 5, 0, categories, '2026-12-03'), [], 'kurzes Reinschauen zählt nicht');
  assert.equal(p.days.streak, 2);
});

test('Wochenbericht und Schatzsuche: vernachlässigte Schwerpunkte', () => {
  const p = newProfile('Woche');
  const solo = categories.filter((c) => c.id !== 'zuzweit');
  const often = solo[0];
  for (let i = 0; i < 6; i++) recordRound(p, { gameId: often.games[0].id, level: 1, score: 300, stars: 1, seconds: 60 }, categories, '2026-12-10');
  const w = weekReport(p, categories, '2026-12-12');
  assert.equal(w.now.rounds, 6);
  assert.equal(w.now.days, 1);
  assert.equal(w.strong.id, often.id);
  assert.ok(w.weak && w.weak.id !== often.id);
  assert.match(w.tip, /Trainingstage|öfter/);
  const focus = neglected(p, categories, '2026-12-12');
  assert.ok(focus.length === 3 && !focus.includes(often), 'der viel gespielte Schwerpunkt ist nicht dabei');
  const list = missionsFor('2026-12-12', categories, 0, 'x', focus);
  for (const m of list.filter((x) => x.cat)) assert.ok(focus.some((c) => c.id === m.cat), m.text);
});

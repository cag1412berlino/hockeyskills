import test from 'node:test';
import assert from 'node:assert/strict';
import { allGames } from '../src/games/index.js';
import { newPlan, cleanPlan, planToCode, planFromCode, planSummary, turnCount, TrainingRun } from '../src/trainer.js';

const games = allGames.filter((g) => !g.finale);
const four = games.slice(0, 4);
const seq = (n) => { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

test('Trainingsplan: alle Kinder spielen dieselbe Übung, dann kommt die nächste', () => {
  const plan = { ...newPlan(four), minutes: 0, reps: 1, turn: 'uebung' };
  const run = new TrainingRun(plan, games, ['A', 'B', 'C']);
  const turns = [];
  for (let t = run.next(); t; t = run.next()) turns.push(`${t.game.id}:${t.player}`);
  assert.equal(turns.length, 12, 'jede Übung einmal für jedes Kind');
  assert.deepEqual(turns.slice(0, 4), [`${four[0].id}:A`, `${four[0].id}:B`, `${four[0].id}:C`, `${four[1].id}:A`]);
});

test('Trainingsplan: mit jedem Kind kommt die nächste Übung, zwei Runden je Übung', () => {
  const plan = { ...newPlan(four), minutes: 0, reps: 2, turn: 'kind' };
  const run = new TrainingRun(plan, games, ['A', 'B']);
  const t = [run.next(), run.next(), run.next()];
  assert.deepEqual(t.map((x) => x.player), ['A', 'B', 'A']);
  assert.deepEqual(t.map((x) => x.game.id), [four[0].id, four[0].id, four[1].id]);
});

test('Trainingsplan: die Zeit bestimmt die Rundenzahl, zufällig ohne direkte Wiederholung', () => {
  const plan = { ...newPlan(four), minutes: 20, seconds: 60, pause: 10, order: 'zufall' };
  assert.equal(turnCount(plan, 1), Math.floor(1200 / (60 + 10 + 3.5 + 1)));
  const run = new TrainingRun(plan, games, [null], seq(7));
  let last = null, n = 0;
  for (let t = run.next(); t; t = run.next()) { assert.notEqual(t.game, last, 'nicht zweimal hintereinander'); last = t.game; n++; }
  assert.equal(n, run.total);
  assert.match(planSummary(plan, 3), /Runden · etwa \d+ Minuten · jedes Kind/);
});

test('Trainingsplan: Stufe je Übung, prüfen und als Link ohne Spieler teilen', () => {
  const plan = { ...newPlan(four), level: 2, levels: { [four[1].id]: 3 }, players: ['p1', 'p2'], name: 'Dienstag U8' };
  const run = new TrainingRun({ ...plan, minutes: 0 }, games, []);
  assert.equal(run.next().level, 2);
  assert.equal(run.next().level, 3);
  const back = planFromCode(planToCode(plan), games);
  assert.equal(back.name, 'Dienstag U8');
  assert.deepEqual(back.ids, plan.ids);
  assert.deepEqual(back.players, [], 'der Link enthält keine Spieler');
  assert.ok(!planToCode(plan).includes('p1'));
  assert.equal(planFromCode('kaputt!!', games), null);
  const clean = cleanPlan({ ids: ['gibtsnicht', four[0].id], seconds: 7, minutes: 999, levels: { x: 2 } }, games);
  assert.deepEqual(clean.ids, [four[0].id]);
  assert.equal(clean.seconds, 60);
  assert.equal(clean.minutes, 20);
  assert.deepEqual(clean.levels, {});
});

test('Trainingsplan: Zusammenfassung je Kind', () => {
  const run = new TrainingRun({ ...newPlan(four), minutes: 0 }, games, [{ name: 'Lea' }, { name: 'Mats' }]);
  for (let i = 0; i < 4; i++) { const t = run.next(); run.add({ who: t.who, score: 100 * (i + 1), stars: 1, seconds: 60 }); }
  const s = run.summary();
  assert.deepEqual(s.map((r) => [r.name, r.rounds, r.score, r.stars, r.minutes]), [['Lea', 2, 400, 2, 2], ['Mats', 2, 600, 2, 2]]);
  assert.equal(run.played, 240);
});

test('Trainingsplan: Vorlagen enthalten nur echte Übungen und ergeben gültige Pläne', async () => {
  const { TEMPLATES, planFromTemplate } = await import('../src/trainer.js');
  assert.ok(TEMPLATES.length >= 6);
  for (const t of TEMPLATES) {
    for (const id of t.ids) assert.ok(games.some((g) => g.id === id), `${t.name}: ${id}`);
    const p = planFromTemplate(t.id, games);
    assert.deepEqual(p.ids, t.ids);
    assert.equal(p.minutes, t.minutes);
    assert.ok(turnCount(p, 1) > 0);
  }
});

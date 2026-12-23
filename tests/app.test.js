import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { newProfile } from '../src/profile.js';

test('App: eine gezählte Runde liefert Punkte und neue Abzeichen (für die Ergebnis-Show)', () => {
  const app = createApp({ engine: { field: { w: 1920, h: 1080 } }, sound: {}, voice: { say() {} }, music: { stop() {} } });
  const p = newProfile('Test');
  const rewards = app.record({ game: app.games.find((g) => g.id !== app.daily().id), // nicht die Übung des Tages (die zählt doppelt)
    level: 1, score: 400, stars: 1, maxMult: 2, touches: 120, seconds: 60 }, p);
  assert.ok(rewards, 'record() muss die Belohnungen zurückgeben');
  assert.equal(rewards.xp, 400);
  const ids = rewards.badges.map((b) => b.id);
  for (const id of ['first', 'star1', 'touch100', 'mult2']) assert.ok(ids.includes(id), id);
});

test('Übungsmodus: Abzeichen zum Ausprobieren, das echte Profil bleibt unberührt', () => {
  const app = createApp({ engine: { field: { w: 1920, h: 1080 } }, sound: {}, voice: { say() {} }, music: { stop() {} } });
  const p = newProfile('Test');
  app.practice = () => true;
  const r = app.record({ game: app.games[0], level: 1, score: 400, stars: 1, maxMult: 2 }, p);
  assert.ok(r.practice);
  assert.ok(r.badges.some((b) => b.id === 'first'), 'Abzeichen kommt auch im Übungsmodus');
  assert.equal(p.xp, 0);
  assert.deepEqual(p.badges, {});
  assert.equal(p.stats.rounds, 0);
  // dasselbe Abzeichen nicht zweimal in derselben Übungszeit
  assert.ok(!app.record({ game: app.games[0], level: 1, score: 400, stars: 1 }, p).badges.some((b) => b.id === 'first'));
  // Übungsmodus verlassen: alles weg, beim nächsten Üben gibt es es wieder
  app.endPractice();
  assert.ok(app.record({ game: app.games[0], level: 1, score: 400, stars: 1 }, p).badges.some((b) => b.id === 'first'));
  app.practice = () => false;
  const real = app.record({ game: app.games[0], level: 1, score: 400, stars: 1 }, p);
  assert.ok(!real.practice && real.badges.some((b) => b.id === 'first'));
  assert.equal(app.practiceCopy, null);
});

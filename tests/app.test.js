import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { newProfile } from '../src/profile.js';

test('App: eine gezählte Runde liefert Punkte und neue Abzeichen (für die Ergebnis-Show)', () => {
  const app = createApp({ engine: { field: { w: 1920, h: 1080 } }, sound: {}, voice: { say() {} }, music: { stop() {} } });
  const p = newProfile('Test');
  const rewards = app.record({ game: app.games[0], level: 1, score: 400, stars: 1, maxMult: 2, touches: 120, seconds: 60 }, p);
  assert.ok(rewards, 'record() muss die Belohnungen zurückgeben');
  assert.equal(rewards.xp, 400);
  const ids = rewards.badges.map((b) => b.id);
  for (const id of ['first', 'star1', 'touch100', 'mult2']) assert.ok(ids.includes(id), id);
});

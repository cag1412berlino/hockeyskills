// Die Erklärung vor einer Übung kommt nur, wenn sie neu ist oder ein paar Tage nicht gespielt wurde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayScene } from '../src/scenes.js';
import { allGames } from '../src/games/index.js';
import { newProfile, dateString } from '../src/profile.js';

const silent = new Proxy({}, { get: () => () => {} });
function start(profile, opts = {}, app0 = {}) {
  const said = [];
  const app = Object.assign(app0, {
    engine: { field: { w: 1600, h: 1000, scale: 1 }, shake() {} },
    config: { speed: 1, demos: false }, profile, sound: silent, music: silent,
    voice: { say: (t) => said.push(t) },
    palette: () => ['hsl(212 90% 55%)', 'hsl(196 90% 55%)', 'hsl(226 90% 62%)', 'hsl(204 90% 72%)'],
    save() {}, menu() {}, record: () => ({ xp: 0, badges: [] }), result() {},
  });
  const game = allGames.find((g) => g.id === 'targets');
  new PlayScene(app, game, 1, null, opts);
  return said.some((t) => t.includes(game.hint));
}

test('Erklärung: neu ja, gerade gespielt nein, nach Tagen wieder ja', () => {
  const p = newProfile('Test');
  assert.equal(start(p), true);                                  // neu
  assert.equal(start(p, { quick: true }), false);                // „Nochmal“
  p.history.push({ d: dateString(), g: 'targets', l: 1, s: 100, st: 1, n: 5 });
  assert.equal(start(p), false);                                 // heute gespielt
  const old = newProfile('Alt');
  old.history.push({ d: dateString(new Date(Date.now() - 6 * 86400000)), g: 'targets', l: 1, s: 100, st: 1, n: 5 });
  assert.equal(start(old), true);                                // vor sechs Tagen
  const app = {};
  assert.equal(start(newProfile('A'), {}, app), true);
  assert.equal(start(newProfile('A'), {}, app), false);          // in dieser Sitzung schon erklärt
});

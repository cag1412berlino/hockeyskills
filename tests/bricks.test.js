// Die Ziellinie bei „Klötze“ muss genau dort enden, wo die Kugel wirklich ankommt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayScene } from '../src/scenes.js';
import { allGames } from '../src/games/index.js';
import { newProfile } from '../src/profile.js';

const silent = new Proxy({}, { get: () => () => {} });

test('Klötze: Ziellinie sagt den Landepunkt richtig voraus', () => {
  const app = {
    engine: { field: { w: 1600, h: 1000, scale: 1 }, shake() {} },
    config: { speed: 1, demos: false }, profile: newProfile('Test'),
    sound: silent, voice: silent, music: silent,
    palette: () => ['hsl(212 90% 55%)', 'hsl(196 90% 55%)', 'hsl(226 90% 62%)', 'hsl(204 90% 72%)'],
    save() {}, menu() {}, record: () => ({ xp: 0, badges: [] }), result() {},
  };
  const scene = new PlayScene(app, allGames.find((g) => g.id === 'bricks'), 1);
  scene.layout();
  const g = scene.instance;
  const dt = 1 / 60;
  const pairs = [];
  let pred = null, below = false;
  for (let i = 0; i < 60 * 55 && !scene.done; i++) {
    const k = g.puck;
    // Vorhersage holen wie beim Zeichnen (nur wenn die Kugel fliegt)
    if (g.wait <= 0 && k.vy > 0 && pred == null) { const p = g.path(); pred = p && p[p.length - 1].x; }
    if (k.vy < 0) pred = null;
    const ball = { x: pred ?? k.x, y: 900, vx: 0, vy: 0, visible: true }; // das Brett folgt der Vorhersage
    scene.update(dt, ball);
    const at = g.puck.vy < 0 && g.puck.y >= g.padY - 25; // gerade vom Brett abgeprallt
    if (at && !below && pred != null) { pairs.push([pred, g.puck.x]); pred = null; }
    below = at;
  }
  if (process.env.SHOW) console.log(JSON.stringify(pairs.map((q) => q.map(Math.round))));
  assert.ok(pairs.length >= 5, `nur ${pairs.length} Landungen`);
  for (const [p, real] of pairs) assert.ok(Math.abs(p - real) < 12, `vorhergesagt ${Math.round(p)}, gelandet ${Math.round(real)}`);
});

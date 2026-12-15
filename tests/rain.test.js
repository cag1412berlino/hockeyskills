import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayScene } from '../src/play.js';
import { games } from '../src/games/index.js';
import { newProfile } from '../src/profile.js';
import { BALL_RADIUS } from '../src/engine.js';

const silent = new Proxy({}, { get: () => () => {} });
const rain = games.find((g) => g.id === 'rain');

function scene(level, opts = {}) {
  const app = {
    engine: { field: { w: 2000, h: 1000, scale: 1 }, shake() {} },
    config: { speed: 1, demos: false },
    profile: newProfile('Test'),
    sound: silent, voice: silent, music: silent,
    palette: () => ['#58f', '#5df', '#76f', '#9cf'],
    save() {}, menu() {}, record: () => ({ xp: 0, badges: [] }), result() {}, careerRecord() {},
  };
  const s = new PlayScene(app, rain, level, null, { events: false, ...opts });
  s.layout();
  s.countdown = 0;
  return s;
}

/** Ein Kind, das ausweicht: Es sieht die Brocken, die bald unten sind, und läuft zur freien Stelle. */
function dodger(s, ball) {
  const g = s.instance;
  const threats = g.items.filter((it) => it.kind === 'block' && !it.gone && it.y > 250 && it.y < 900);
  const free = (x) => threats.every((it) => Math.abs(x - it.x) > it.w / 2 + BALL_RADIUS * 1.6);
  if (free(ball.x)) return ball.x;
  // nicht unter einem Brocken durchlaufen, der fast unten ist
  const low = threats.filter((it) => it.y > 620);
  const clear = (x) => low.every((it) => Math.max(x, ball.x) < it.x - it.w / 2 - BALL_RADIUS || Math.min(x, ball.x) > it.x + it.w / 2 + BALL_RADIUS);
  let best = ball.x, bd = Infinity;
  for (let x = 80; x <= 1920; x += 20) if (free(x) && clear(x) && Math.abs(x - ball.x) < bd) { bd = Math.abs(x - ball.x); best = x; }
  return best;
}

function play(level, seconds) {
  const s = scene(level);
  const ball = { visible: true, x: 1000, y: 790, vx: 0, vy: 0 };
  let most = 0;
  for (let i = 0; i < seconds * 30 && !s.done; i++) {
    // Kinder sind nicht blitzschnell: höchstens gut ein Feld pro Sekunde
    const goal = dodger(s, ball);
    const step = Math.max(-45, Math.min(45, goal - ball.x));
    ball.x += step; ball.vx = step * 30;
    s.update(1 / 30, ball);
    most = Math.max(most, s.instance.items.filter((it) => it.kind === 'block' && it.y > -40 && it.y < 1000).length);
  }
  return { s, most };
}

test('Steinschlag Leicht: ruhig genug für Kinder – kaum mehr als ein Brocken gleichzeitig, wird kaum schneller', () => {
  const { s, most } = play(1, 120);
  assert.ok(most <= 3, `höchstens drei Brocken gleichzeitig im Bild (${most})`);
  assert.ok(s.instance.items.every((it) => it.kind !== 'block' || it.w < 320), 'keine riesigen Mauern');
  // ein Ausweich-Kind kommt durch zwei Minuten ohne alle Herzen zu verlieren
  assert.ok(!s.done, 'nach zwei Minuten noch im Spiel');
});

test('Steinschlag: Medaillen auf Leicht und Mittel mit gutem Ausweichen erreichbar', () => {
  for (const level of [1, 2]) {
    const s = scene(level, { endless: false });
    const ball = { visible: true, x: 1000, y: 790, vx: 0, vy: 0 };
    for (let i = 0; i < 60 * 30 && !s.done; i++) {
      const step = Math.max(-45, Math.min(45, dodger(s, ball) - ball.x));
      ball.x += step;
      s.update(1 / 30, ball);
    }
    const [bronze] = rain.medals[level - 1];
    assert.ok(s.score >= bronze, `Stufe ${level}: ${s.score} Punkte, Bronze ab ${bronze}`);
  }
});

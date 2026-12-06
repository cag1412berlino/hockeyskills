import test from 'node:test';
import assert from 'node:assert/strict';
import { guardPixels, talkTime, CoachFigure, POSES } from '../src/coachfigure.js';
import { SHOUTS, SHOUT_POSE } from '../src/coach.js';
import { parseColor } from '../src/colorguard.js';
import { setBallHue, safeHue } from '../src/themes.js';

const px = (...rgba) => new Uint8ClampedArray(rgba);
const satOf = (d) => parseColor(`rgb(${d[0]}, ${d[1]}, ${d[2]})`).s;

test('oranger Ball: Haut bleibt natürlich, kräftiges Orange wird blass, Jacke und Weiß bleiben', () => {
  setBallHue(18, 20);
  const skin = px(244, 184, 146, 255);
  assert.equal(guardPixels(skin, safeHue), 0);
  const orange = px(255, 110, 0, 255);
  assert.equal(guardPixels(orange, safeHue), 1);
  assert.ok(satOf(orange) <= 0.19, `Sättigung ${satOf(orange)}`);
  const h = parseColor(`rgb(${orange[0]}, ${orange[1]}, ${orange[2]})`).h;
  assert.ok(Math.abs(h - 26) < 8, `Farbton bleibt warm (${h})`); // nicht ins Grüne geschoben
  const rest = px(31, 47, 110, 255, 255, 255, 255, 255, 20, 20, 20, 255);
  assert.equal(guardPixels(rest, safeHue), 0); // Vereinsblau, Weiß, Schwarz
});

test('durchsichtige Bildpunkte bleiben unberührt', () => {
  setBallHue(18, 20);
  const clear = px(255, 120, 0, 0);
  guardPixels(clear, safeHue);
  assert.deepEqual([...clear], [255, 120, 0, 0]);
});

test('blauer Ball: die blaue Jacke wird gedämpft, die Haut bleibt', () => {
  setBallHue(225, 20);
  const navy = px(31, 47, 140, 255), skin = px(244, 184, 146, 255);
  assert.equal(guardPixels(navy, safeHue), 1);
  assert.equal(guardPixels(skin, safeHue), 0);
  setBallHue(18, 20);
});

test('jeder Zuruf hat eine Geste, die es als Bild gibt', () => {
  for (const kind of Object.keys(SHOUTS)) assert.ok(POSES.includes(SHOUT_POSE[kind]), kind);
});

test('Sprechdauer wächst mit dem Satz und bleibt in Grenzen', () => {
  assert.ok(talkTime('Stark!') < talkTime('Gib Gas, der Rekord ist noch drin!'));
  assert.equal(talkTime(''), 0.9);
  assert.equal(talkTime('x'.repeat(500)), 2.2);
});

test('Gesten: kehren nach der Haltezeit zur neutralen Pose zurück', () => {
  const f = new CoachFigure();
  let t = 10;
  f.now = () => t;
  f.say('Treffer!', 'jubel', 1.2);
  assert.equal(f.pose, 'jubel');
  assert.ok(f.talkUntil > t + 1.2);
  f.sayOnce('Treffer!', 'jubel');           // gleicher Satz: nichts Neues
  assert.equal(f.pose, 'jubel');
  t = 10.5;
  f.update();
  assert.equal(f.pose, 'jubel');
  t = 11.3;
  f.update();
  assert.equal(f.pose, 'neutral');
  assert.ok(t < f.talkUntil); // spricht danach mit neutraler Pose weiter (Mund bewegt sich)
  assert.equal(f.ready, false);              // Bilder gibt es in Node nicht: das Maskottchen springt ein
});

test('Geste ohne Ende wird beim nächsten Auftritt zurückgesetzt', () => {
  const f = new CoachFigure();
  let t = 5;
  f.now = () => t;
  f.say('Rekord geknackt!', 'jubel', Infinity);
  t = 5.3; f.update();
  assert.equal(f.pose, 'jubel');
  t = 20; f.update(); // lange nicht gezeichnet: neuer Auftritt
  assert.equal(f.pose, 'neutral');
});

test('Robin ausgeschaltet: die Figur zeichnet nichts', () => {
  const f = new CoachFigure();
  f.hidden = true;
  let calls = 0;
  const ctx = new Proxy({}, { get: () => () => { calls++; } });
  f.draw(ctx, 100, 500, 400);
  assert.equal(calls, 0);
});

import { contrastPixels } from '../src/coachfigure.js';
test('Kontrast-Version: Robin ganz ohne Farbe – Hautton wird grau, Durchsichtiges bleibt', () => {
  const px = new Uint8ClampedArray([233, 190, 150, 255, 250, 220, 60, 255, 10, 20, 30, 0]);
  contrastPixels(px);
  assert.equal(px[0], px[1]); assert.equal(px[1], px[2]);
  assert.equal(px[4], px[5]); assert.equal(px[5], px[6]);
  assert.deepEqual([...px.slice(8)], [10, 20, 30, 0]);
});

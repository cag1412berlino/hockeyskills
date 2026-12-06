import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Distractors, decide, inRect } from '../src/selfcheck.js';

// Kamera mit 30 Bildern pro Sekunde; seen(t, spots) sagt, welche Flecken die Kamera in diesem Bild sieht.
function run(d, seconds, seen) {
  const found = [];
  for (let t = 0; t <= seconds; t += 1 / 30) found.push(...d.step(t, seen(t, d.gray())));
  return found;
}

test('Störstelle: ein gemalter Fleck verschwindet beim Blinzeltest und wird grau', () => {
  const d = new Distractors();
  // gemalt: Die Kamera sieht den Fleck nur, solange die Stelle nicht grau gemalt wird
  const spot = { x: 300, y: 400 };
  const found = run(d, 3, (t, gray) => (gray.some((g) => Math.hypot(g.x - spot.x, g.y - spot.y) < g.r) ? [] : [spot]));
  assert.equal(found.length, 1);
  assert.equal(d.gray().length, 1);
  assert.equal(d.gray()[0].state, 'gray');
});

test('Störstelle: ein echter, ruhender Ball bleibt beim Blinzeltest sichtbar und wird nicht grau', () => {
  const d = new Distractors();
  const found = run(d, 4, () => [{ x: 500, y: 500 }]);
  assert.equal(found.length, 0);
  assert.equal(d.gray().length, 0);
  assert.equal(d.spots[0].state, 'real');
});

test('Störstelle: ein rollender Ball wird gar nicht erst geprüft', () => {
  const d = new Distractors();
  let probes = 0;
  for (let t = 0; t <= 4; t += 1 / 30) {
    d.step(t, [{ x: 100 + t * 300, y: 400 }]);
    probes += d.gray().length;
  }
  assert.equal(probes, 0);
});

test('Störstelle: die graue Stelle läuft nach einer Weile ab', () => {
  const d = new Distractors({ keep: 2 });
  const spot = { x: 300, y: 400 };
  run(d, 2, (t, gray) => (gray.length ? [] : [spot]));
  assert.equal(d.gray().length, 1);
  for (let t = 2; t < 5; t += 1 / 30) d.step(t, []);
  assert.equal(d.gray().length, 0);
});

test('inRect: Punkt im Rechteck mit Rand', () => {
  const r = { x: 0, y: 0, w: 100, h: 50 };
  assert.ok(inRect({ x: 50, y: 25 }, r));
  assert.ok(inRect({ x: 105, y: 25 }, r, 10));
  assert.ok(!inRect({ x: 120, y: 25 }, r, 10));
  assert.ok(!inRect({ x: 0, y: 0 }, null));
});

test('Selbst-Check: Modus und Robin werden aus den Messungen gewählt', () => {
  const good = { ball: true, noise: 0 }, noisy = { ball: true, noise: 3 }, blind = { ball: false, noise: 0 };
  // beide gut: es bleibt, wie es ist
  assert.equal(decide({ dark: good, light: good }, { inverted: true }).inverted, true);
  assert.equal(decide({ dark: good, light: good }, { inverted: false }).inverted, false);
  // nur weiß gut
  assert.equal(decide({ dark: noisy, light: good }).inverted, true);
  assert.equal(decide({ dark: blind, light: good }).inverted, true);
  // nur dunkel gut
  assert.equal(decide({ dark: good, light: blind }, { inverted: true }).inverted, false);
  // Ball nirgends gefunden: weniger Störungen entscheiden
  assert.equal(decide({ dark: { ball: false, noise: 2 }, light: blind }).inverted, true);
  // Robin
  assert.equal(decide({ dark: good, light: good, robin: { farbe: 0, kontrast: 0 } }).coach, 'farbe');
  assert.equal(decide({ dark: good, light: good, robin: { farbe: 2, kontrast: 0 } }).coach, 'kontrast');
  assert.equal(decide({ dark: good, light: good, robin: { farbe: 2, kontrast: 1 } }).coach, 'aus');
  // ohne Robin-Messung bleibt seine Einstellung
  assert.equal(decide({ dark: good, light: good }, { coach: 'aus' }).coach, 'aus');
  // es gibt immer eine Erklärung
  assert.ok(decide({ dark: good, light: good, robin: { farbe: 0, kontrast: 0 } }).notes.length >= 2);
});

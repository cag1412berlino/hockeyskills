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
  assert.equal(decide({ dark: good, light: good }, { inverted: false }).inverted, true);
  // nur weiß gut
  assert.equal(decide({ dark: noisy, light: good }).inverted, true);
  assert.equal(decide({ dark: blind, light: good }).inverted, true);
  // nur dunkel gut
  const d = decide({ dark: good, light: blind }, { inverted: true });
  assert.equal(d.inverted, true);
  assert.ok(d.notes.some((n) => /dunklen Modus/.test(n)));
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

test('Selbst-Check: Boden messen und daraus einen Vorschlag machen', async () => {
  const { floorStats, floorAdvice } = await import('../src/selfcheck.js');
  // gleichmäßig hellgrauer Boden
  const w = 30, h = 30, data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([200, 200, 200, 255], i * 4);
  const grey = floorStats(data, w, h);
  assert.ok(Math.abs(grey.v - 200 / 255) < 0.01 && grey.s < 0.01);
  // gelblicher Boden: Farbton um 50°
  for (let i = 0; i < w * h; i++) data.set([220, 200, 120, 255], i * 4);
  const beige = floorStats(data, w, h);
  assert.ok(beige.h > 40 && beige.h < 60 && beige.s > 0.4);
  // Vorlieben
  assert.equal(floorAdvice({ dark: { v: 0.1, s: 0, h: 0 }, light: { v: 0.8, s: 0, h: 0 } }).prefer, null);
  assert.equal(floorAdvice({ dark: { v: 0.5, s: 0, h: 0 }, light: { v: 0.9, s: 0, h: 0 } }).prefer, 'light');
  assert.equal(floorAdvice({ dark: { v: 0.6, s: 0, h: 0 }, light: { v: 0.65, s: 0, h: 0 } }).prefer, 'light');
  assert.equal(floorAdvice({ dark: { v: 0.05, s: 0, h: 0 }, light: { v: 0.3, s: 0, h: 0 } }).prefer, 'dark');
  // gelber Boden und gelber Ball: anderer Ball wird vorgeschlagen (nicht gelb)
  const tip = floorAdvice({ dark: { v: 0.1, s: 0, h: 0 }, light: beige }, 55).notes.join(' ');
  assert.match(tip, /pinker|oranger/);
  assert.doesNotMatch(tip, /gelber Ball/);
  // Der Modus bleibt immer weiß, egal was der Boden bevorzugt
  const good = { ball: true, noise: 0 };
  assert.equal(decide({ dark: good, light: good, floor: { prefer: 'light', notes: [] } }, { inverted: false }).inverted, true);
  assert.equal(decide({ dark: good, light: good, floor: { prefer: 'dark', notes: [] } }, { inverted: true }).inverted, true); // immer weiß
  // auch wenn nur der dunkle Modus den Ball findet
  assert.equal(decide({ dark: good, light: { ball: false, noise: 0 }, floor: { prefer: 'light', notes: [] } }).inverted, true); // immer weiß (nur ein Tipp)
});

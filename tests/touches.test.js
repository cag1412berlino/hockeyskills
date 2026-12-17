import test from 'node:test';
import assert from 'node:assert/strict';
import { TouchCounter } from '../src/touches.js';

const run = (path, seconds, fps = 30, noise = 0) => {
  const c = new TouchCounter();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * noise;
  for (let i = 0; i <= seconds * fps; i++) {
    const t = i / fps;
    const p = path(t);
    c.update(1 / fps, { x: p.x + rnd(), y: p.y + rnd(), visible: true });
  }
  return c.count;
};

test('Hin- und Herziehen: jede Vorhand und Rückhand ist ein Kontakt', () => {
  // Zickzack: alle 0,5 s die Richtung wechseln, 6 Sekunden lang = 11 Wechsel
  const zig = (t) => { const k = Math.floor(t / 0.5); const f = t / 0.5 - k; const a = k % 2 ? 1 - f : f; return { x: 300 + 400 * a, y: 500 }; };
  const n = run(zig, 6, 30, 3);
  assert.ok(n >= 10 && n <= 12, `gezählt: ${n}`);
});

test('Geradeaus rollen, Zittern und stilles Liegen zählen nicht', () => {
  assert.equal(run((t) => ({ x: 100 + 200 * t, y: 500 }), 4, 30, 4), 0);
  assert.equal(run(() => ({ x: 500, y: 500 }), 4, 30, 6), 0);
  // sanfter Bogen (Kreis mit 4 s Umlauf) ist kein harter Richtungswechsel
  assert.equal(run((t) => ({ x: 500 + 300 * Math.cos(t * Math.PI / 2), y: 500 + 300 * Math.sin(t * Math.PI / 2) }), 8, 30, 2), 0);
});

test('Ruhenden Ball anschieben zählt', () => {
  const push = (t) => ({ x: t < 1 ? 300 : 300 + 500 * (t - 1), y: 500 });
  assert.equal(run(push, 2, 30, 1), 1);
});

test('Dribbeln nach vorne: jeder schräge Wechsel ist ein Kontakt', () => {
  // 3 Kontakte pro Sekunde, 30 cm breit, dabei 50 cm/s nach vorne – 6 Sekunden = 18 Kontakte
  const U = 5; // Feldeinheiten pro cm
  const dribble = (t) => { const k = Math.floor(t * 3); const f = t * 3 - k; const e = 1 - (1 - f) * (1 - f); return { x: 500 + ((k % 2 ? 1 - e : e) - 0.5) * 30 * U, y: 800 - 50 * U * t }; };
  for (const fps of [30, 20]) {
    const n = run(dribble, 6, fps, 3);
    assert.ok(n >= 16 && n <= 19, `${fps} Bilder/s: ${n} statt 18`);
  }
});

test('Richtungswechsel nach Abbremsen: der Ball bleibt fast stehen und geht zurück', () => {
  // Hin und her, der Ball wird vor jedem Wechsel ganz langsam (2 Wechsel pro Sekunde, 6 s = 11)
  const zig = (t) => { const k = Math.floor(t * 2); const f = t * 2 - k; const e = 1 - (1 - f) * (1 - f); return { x: 300 + 250 * (k % 2 ? 1 - e : e), y: 500 }; };
  const n = run(zig, 6, 30, 3);
  assert.ok(n >= 10 && n <= 12, `gezählt: ${n}`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { sentences } from '../src/sound.js';

test('Ansagen werden in Sätze zerlegt, wie sie aufgenommen sind', () => {
  assert.deepEqual(sentences("So geht's. Triff die Kugel, aber weiche der Wolke aus!"), ["So geht's.", 'Triff die Kugel, aber weiche der Wolke aus!']);
  assert.deepEqual(sentences('  Goldregen!   Dreifache Punkte! '), ['Goldregen!', 'Dreifache Punkte!']);
  assert.deepEqual(sentences('Breit ziehen'), ['Breit ziehen']);
  assert.deepEqual(sentences(''), []);
});

test('Ansagen werden aus Aufnahmen zusammengesetzt, Fehlendes wird übersprungen', async () => {
  const { plan } = await import('../src/sound.js');
  const lines = { 'Trick-Kette!': 'a.mp3', 'Langer Vorhandzieher': 'b.mp3', Dann: 'c.mp3', 'Rückzieher': 'd.mp3', 'Nächste Übung': 'e.mp3', 'Slalom.': 'f.mp3' };
  assert.deepEqual(plan('Trick-Kette! Langer Vorhandzieher. Dann: Rückzieher.', lines), ['a.mp3', 'b.mp3', 'c.mp3', 'd.mp3']);
  assert.deepEqual(plan('Nächste Übung: Slalom.', lines), ['e.mp3', 'f.mp3']);
  assert.deepEqual(plan('Hallo Toni!', lines), []);
});

test('Über 100 Anfeuer-Sprüche, ohne Zahlen, Blau-Weiss immer mit ss', async () => {
  const { allCheers, cheer, CHEERS } = await import('../src/cheers.js');
  const all = allCheers();
  assert.ok(all.length >= 100);
  assert.equal(new Set(all).size, all.length);
  for (const s of all) {
    assert.ok(!/\d/.test(s), s);
    assert.ok(!/Weiß/.test(s), s);
  }
  for (const kind of Object.keys(CHEERS)) assert.ok(CHEERS[kind].includes(cheer(kind)), kind);
});

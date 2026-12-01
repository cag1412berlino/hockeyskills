import test from 'node:test';
import assert from 'node:assert/strict';
import { sentences } from '../src/sound.js';

test('Ansagen werden in Sätze zerlegt, wie sie aufgenommen sind', () => {
  assert.deepEqual(sentences("So geht's. Triff die Kugel, aber weiche der Wolke aus!"), ["So geht's.", 'Triff die Kugel, aber weiche der Wolke aus!']);
  assert.deepEqual(sentences('  Goldregen!   Dreifache Punkte! '), ['Goldregen!', 'Dreifache Punkte!']);
  assert.deepEqual(sentences('Breit ziehen'), ['Breit ziehen']);
  assert.deepEqual(sentences(''), []);
});

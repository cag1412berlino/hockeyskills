import test from 'node:test';
import assert from 'node:assert/strict';
import { setDictionary, tr, missing } from '../src/i18n.js';
import EN from '../src/lang/en.js';

test('Englisch: jeder Eintrag hat gleich viele Platzhalter', () => {
  for (const [de, en] of Object.entries(EN)) {
    const n = (de.match(/\{\}/g) ?? []).length;
    const plain = (en.match(/\{\}/g) ?? []).length;
    const numbered = new Set(en.match(/\{\d\}/g) ?? []).size;
    assert.ok(plain === n || (plain === 0 && numbered === n), `${de} → ${en}`);
  }
});

test('Englisch: genau, mit Werten, groß geschrieben, zusammengesetzt, Zahlen', () => {
  setDictionary(EN);
  try {
    assert.equal(tr('Bande-Dreieck'), 'Board Triangle');
    assert.equal(tr('Übung 2 von 5'), 'Drill 2 of 5');
    assert.equal(tr('Angenommen! +12 – jetzt Vorhand-Zieher!'), 'Received! +12 – now Forehand drag!');
    assert.equal(tr('PUNKTE'), 'POINTS');
    assert.equal(tr('1.880 Punkte'), '1,880 points');
    assert.equal(tr('Umlaufen →'), 'Go around →');
    assert.equal(tr(tr('Spiel')), tr('Spiel')); // nie doppelt übersetzen
    assert.equal(tr('Toni'), 'Toni');
    assert.ok(missing.has('Toni'));
  } finally {
    setDictionary(null);
  }
  assert.equal(tr('Bande-Dreieck'), 'Bande-Dreieck'); // Deutsch: unverändert
});

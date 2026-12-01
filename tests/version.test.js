import test from 'node:test';
import assert from 'node:assert/strict';

test('Versionsliste: neueste zuerst, jede Version mit Uhrzeit und Text', async () => {
  const { CHANGELOG, VERSION, versionTime } = await import('../src/version.js');
  assert.equal(VERSION, CHANGELOG[0].v);
  for (let i = 0; i < CHANGELOG.length; i++) {
    assert.match(CHANGELOG[i].time, /^\d{4}-\d\d-\d\d \d\d:\d\d$/);
    assert.ok(CHANGELOG[i].text.length > 5);
    if (i) assert.ok(CHANGELOG[i].v < CHANGELOG[i - 1].v);
  }
  assert.equal(versionTime({ time: '2026-12-01 18:50' }), '01.12.2026, 18:50 Uhr');
});

test('Zahlen für die Sprachaufnahmen werden ausgeschrieben', async () => {
  const { numberWords, spoken } = await import('../src/spoken.js');
  assert.equal(numberWords(21), 'einundzwanzig');
  assert.equal(numberWords(1500), 'eintausendfünfhundert');
  assert.equal(numberWords(160000), 'einhundertsechzigtausend');
  assert.equal(numberWords(1000000), 'eine Million');
  assert.equal(spoken('Bring den Ball auf 18 km/h.'), 'Bring den Ball auf achtzehn Kilometer pro Stunde.');
  assert.equal(spoken('Schaffe eine Serie x3'), 'Schaffe eine Serie mal drei');
  assert.equal(spoken('Sammle 18.000 Punkte'), 'Sammle achtzehntausend Punkte');
});

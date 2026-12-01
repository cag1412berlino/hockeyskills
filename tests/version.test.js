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

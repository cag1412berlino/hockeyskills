import test from 'node:test';
import assert from 'node:assert/strict';
import { newId, normalizeId, cleanProfile, cleanEvent, Limiter, ID_CHARS, ID_LENGTH } from '../api/logic.js';
import { publicData, normalizeCode, PRIVATE_FIELDS } from '../src/cloud.js';
import { PRIVATE_FIELDS as SERVER_PRIVATE } from '../api/logic.js';
import { newProfile } from '../src/profile.js';

test('Vereinsserver: Codes sind 6 Zeichen ohne Verwechsler und lassen sich bequem eingeben', () => {
  const id = newId();
  assert.equal(id.length, ID_LENGTH);
  assert.ok([...id].every((c) => ID_CHARS.includes(c)));
  assert.ok(!/[01OIL]/.test(ID_CHARS));
  assert.equal(normalizeId('k7m 2qx'), 'K7M2QX');
  assert.equal(normalizeId('K7M-2QX'), 'K7M2QX');
  assert.equal(normalizeId('K7M2Q'), null);
  assert.equal(normalizeId('K7M2Q0'), null);
  assert.equal(normalizeCode('k7m 2qx'), 'K7M2QX'); // App prüft genauso
});

test('Vereinsserver: Name, Alter und Rückennummer werden nie gespeichert', () => {
  const p = { ...newProfile('Toni'), birthYear: 2016, number: 7, cloud: 'K7M2QX', xp: 900 };
  const sent = publicData(p);
  for (const k of ['name', 'birthYear', 'number', 'cloud', 'id']) assert.ok(!(k in sent), k);
  assert.equal(sent.xp, 900);
  // der Server entfernt sie zur Sicherheit noch einmal
  const stored = JSON.parse(cleanProfile({ ...sent, name: 'Toni', birthYear: 2016 }));
  assert.ok(!('name' in stored) && !('birthYear' in stored));
  assert.deepEqual([...PRIVATE_FIELDS].sort(), [...SERVER_PRIVATE].sort());
  assert.equal(cleanProfile('x'), null);
  assert.equal(cleanProfile({ big: 'x'.repeat(500_000) }), null);
});

test('Vereinsserver: nur bekannte Ereignisse, Zahlen begrenzt', () => {
  assert.equal(cleanEvent({ event: 'hack' }), null);
  const e = cleanEvent({ event: 'game_end', params: { game_id: 'slalom', level: 2, touches: 1e9, seconds: 61.4, practice: true, game_name: 'Slalom' }, lang: 'en' });
  assert.equal(e.game, 'slalom');
  assert.equal(e.touches, 100_000);
  assert.equal(e.seconds, 61);
  assert.equal(e.practice, 1);
  assert.equal(e.lang, 'en');
  assert.equal(cleanEvent({ event: 'game_end', params: { game_id: "x'; DROP TABLE" } }).game, null);
});

test('Vereinsserver: Bremse je Adresse und Stunde', () => {
  const l = new Limiter();
  const t = Date.UTC(2026, 0, 1, 10);
  assert.ok(l.allow('a', 2, t) && l.allow('a', 2, t));
  assert.ok(!l.allow('a', 2, t));
  assert.ok(l.allow('b', 2, t));
  assert.ok(l.allow('a', 2, t + 3_600_000)); // neue Stunde
});

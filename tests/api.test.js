import test from 'node:test';
import assert from 'node:assert/strict';
import { newId, normalizeId, cleanProfile, cleanEvent, Limiter, ID_CHARS, ID_LENGTH } from '../api/logic.js';
import { publicData, normalizeCode, PRIVATE_FIELDS } from '../src/cloud.js';
import { PRIVATE_FIELDS as SERVER_PRIVATE } from '../api/logic.js';
import { newProfile } from '../src/profile.js';

test('Server: Codes sind 6 Zeichen ohne Verwechsler und lassen sich bequem eingeben', () => {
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

test('Server: Name, Alter und Rückennummer werden nie gespeichert', () => {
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

test('Server: nur bekannte Ereignisse, Zahlen begrenzt', () => {
  assert.equal(cleanEvent({ event: 'hack' }), null);
  const e = cleanEvent({ event: 'game_end', params: { game_id: 'slalom', level: 2, touches: 1e9, seconds: 61.4, practice: true, game_name: 'Slalom' }, lang: 'en' });
  assert.equal(e.game, 'slalom');
  assert.equal(e.touches, 100_000);
  assert.equal(e.seconds, 61);
  assert.equal(e.practice, 1);
  assert.equal(e.lang, 'en');
  assert.equal(cleanEvent({ event: 'game_end', params: { game_id: "x'; DROP TABLE" } }).game, null);
});

test('Server: Bremse je Adresse und Stunde', () => {
  const l = new Limiter();
  const t = Date.UTC(2026, 0, 1, 10);
  assert.ok(l.allow('a', 2, t) && l.allow('a', 2, t));
  assert.ok(!l.allow('a', 2, t));
  assert.ok(l.allow('b', 2, t));
  assert.ok(l.allow('a', 2, t + 3_600_000)); // neue Stunde
});

// ---------- Teilen mit Freunden ----------
import { newShareId, normalizeShareId, shareView, weekStart as serverWeekStart, cleanDevice, SHARE_LENGTH } from '../api/logic.js';
import { parseShare, shareUrl, addFriend, removeFriend } from '../src/cloud.js';
import { completeProfile, weekStart } from '../src/profile.js';

test('Teilen: Links sind 10 Zeichen, lassen sich aus dem ganzen Link lesen und nicht mit dem Spieler-Code verwechseln', () => {
  const id = newShareId();
  assert.equal(id.length, SHARE_LENGTH);
  assert.equal(normalizeShareId(id.toLowerCase()), id);
  assert.equal(parseShare(shareUrl(id)), id);
  assert.equal(parseShare(`Schau mal: ${shareUrl(id)} !`), id);
  assert.equal(parseShare(id), id);
  assert.equal(parseShare('K7M 2QX'), null); // ein Spieler-Code ist kein Link zum Teilen
  assert.equal(normalizeId(id), null); // und umgekehrt: mit dem Link kann man nichts schreiben
  assert.equal(cleanDevice('abc123def4567890'), 'abc123def4567890');
  assert.equal(cleanDevice('<script>'), null);
});

test('Teilen: Freunde sehen Punkte, Sterne, Abzeichen, Rekorde und die Woche – nie Verlauf oder Namen', () => {
  const p = { ...newProfile('Toni'), xp: 4200, badges: { first: '2026-11-01', streak3: '2026-11-03' }, highscores: { 'targets:1': 900 } };
  p.stats.rounds = 12; p.stats.stars = 20;
  p.history = [
    { d: '2026-11-29', g: 'targets', s: 500, st: 2 }, // Vorwoche (Sonntag)
    { d: '2026-12-01', g: 'targets', s: 700, st: 3 }, // Dienstag dieser Woche
    { d: '2026-12-03', g: 'cloud', s: 300, x: 350, st: 1 },
  ];
  const stored = JSON.parse(cleanProfile(publicData({ ...p, friendNames: { ABCDEFGHJK: 'Max' }, shareLabels: { X: 'Oma' } })));
  assert.ok(!('friendNames' in stored) && !('shareLabels' in stored), 'Namen der Freunde bleiben auf dem Gerät');
  const v = shareView(stored, '2026-12-04');
  assert.deepEqual(Object.keys(v).sort(), ['badges', 'highscores', 'rounds', 'stars', 'week', 'xp']);
  assert.equal(v.xp, 4200);
  assert.deepEqual(v.badges.sort(), ['first', 'streak3']);
  assert.deepEqual(v.week, { from: '2026-11-30', rounds: 2, points: 1050, stars: 4 });
  assert.ok(!JSON.stringify(v).includes('history') && !JSON.stringify(v).includes('Toni'));
  assert.equal(serverWeekStart('2026-12-06'), weekStart('2026-12-06')); // Sonntag gehört noch zur Woche ab Montag
  assert.equal(serverWeekStart('2026-11-30'), '2026-11-30');
  assert.deepEqual(shareView(null, '2026-12-04').highscores, {});
});

test('Teilen: Freunde werden mit dem Code gesichert, ihre Namen nicht', () => {
  const p = completeProfile({ name: 'Toni' });
  addFriend(p, 'ABCDEFGHJK', 'Max');
  addFriend(p, 'ABCDEFGHJK', 'Max'); // doppelt zählt einmal
  assert.deepEqual(p.friends, ['ABCDEFGHJK']);
  const sent = publicData(p);
  assert.deepEqual(sent.friends, ['ABCDEFGHJK']);
  assert.ok(!('friendNames' in sent));
  // zurückgeholt auf einem neuen Gerät: Links da, Namen leer
  const back = completeProfile({ ...sent, name: 'Toni' });
  assert.deepEqual(back.friends, ['ABCDEFGHJK']);
  assert.deepEqual(back.friendNames, {});
  removeFriend(p, 'ABCDEFGHJK');
  assert.deepEqual(p.friends, []);
});

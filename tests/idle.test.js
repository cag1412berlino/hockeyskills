import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextMatch, announcement, scheduleData, IdleWatch, IDLE_AFTER } from '../src/idle.js';
import { parseMatches } from '../src/matches.js';

const data = {
  teams: [
    { name: '1. Herren', naechste: [{ datum: '2027-04-03T15:00', gegner: 'Zehlendorfer Wespen', heim: false }] },
    { name: '1. Damen', naechste: [{ datum: '2027-04-10T14:00', gegner: 'Berliner HC 2', heim: true }, { datum: '2026-01-01T12:00', gegner: 'alt', heim: true }] },
  ],
};

test('Leerlauf: das nächste Heimspiel geht vor, vergangene Spiele zählen nicht', () => {
  const m = nextMatch(data, new Date('2027-04-01T10:00'));
  assert.equal(m.team.name, '1. Damen');
  assert.equal(m.game.gegner, 'Berliner HC 2');
});

test('Leerlauf: ohne Heimspiel das nächste Auswärtsspiel, ohne Spiele nichts', () => {
  const m = nextMatch({ teams: [data.teams[0]] }, new Date('2027-04-01T10:00'));
  assert.deepEqual(announcement(m, new Date('2027-04-01T10:00')), ['Samstag, 15 Uhr', '1. Herren auswärts bei Zehlendorfer Wespen']);
  assert.equal(nextMatch({ teams: [] }), null);
  assert.equal(announcement(null), null);
});

test('Leerlauf: Ankündigung mit Wochentag, Heute, Morgen und Datum', () => {
  const m = nextMatch(data, new Date('2027-04-05T10:00'));
  assert.deepEqual(announcement(m, new Date('2027-04-05T10:00')), ['Samstag, 14 Uhr', '1. Damen gegen Berliner HC 2 – bei uns in der Halle, kommt vorbei!']);
  assert.equal(announcement(m, new Date('2027-04-10T09:00'))[0], 'Heute, 14 Uhr');
  assert.equal(announcement(m, new Date('2027-04-09T09:00'))[0], 'Morgen, 14 Uhr');
  assert.equal(announcement(m, new Date('2027-03-01T09:00'))[0], 'Samstag, 10. April, 14 Uhr');
});

test('Leerlauf: beginnt nach 20 Sekunden ohne Ballbewegung, Bewegung setzt zurück', () => {
  const w = new IdleWatch();
  const ball = { visible: true, x: 100, y: 100 };
  for (let t = 0; t < IDLE_AFTER - 1; t++) assert.equal(w.update(1, ball), false);
  ball.x = 300;
  assert.equal(w.update(1, ball), false);
  let idle = false;
  for (let t = 0; t < IDLE_AFTER; t++) idle = w.update(1, ball);
  assert.equal(idle, true);
  const none = new IdleWatch();
  let gone = false;
  for (let t = 0; t < IDLE_AFTER; t++) gone = none.update(1, { visible: false });
  assert.equal(gone, true);
});

test('Leerlauf: das nächste Spiel kommt aus dem Hallen-Spielplan (spiele.csv)', () => {
  const plan = parseMatches('Datum;Uhrzeit;Mannschaft;Gegner;Heim\n05.12.2026;15:00;Herren;Z88;ja\n28.11.2026;14:30;Damen;Wespen;nein');
  const m = nextMatch(scheduleData(plan), new Date('2026-12-02T12:00'));
  assert.deepEqual(announcement(m, new Date('2026-12-02T12:00')), ['Samstag, 15 Uhr', '1. Herren gegen Z88 – bei uns in der Halle, kommt vorbei!']);
  assert.equal(nextMatch(scheduleData([]), new Date('2026-12-02T12:00')), null);
});

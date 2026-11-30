import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTable, readMatches, summarize } from '../tools/spielplan-lesen.js';

// So sieht der sichtbare Text einer Liga-Seite aus (gekürzt)
const PAGE = [
  'Spielplan', 'Alle Spiele', 'Aktueller Spieltag',
  'Sonntag 06.09.2026', 'TC Blau-Weiss', '0 : 3', '0 : 2', 'SG Rotation', 'Hauptrunde', 'Sportanlage TC BW Berlin',
  'SC Charlottenburg', '4 : 1', '2 : 1', 'ATV Leipzig', 'Hauptrunde', 'Platz',
  'Samstag 17.10.2026', 'Osternienburger HC', '2 : 4', '1 : 1', 'TC Blau-Weiss', 'Hauptrunde', 'Hockeypark',
  'Sonntag 25.04.2027', 'TC Blau-Weiss', '12:00', 'Osternienburger HC', 'Hauptrunde', 'Sportanlage TC BW Berlin',
  'Sonntag 02.05.2027', 'ATV Leipzig', '--:--', 'TC Blau-Weiss', 'Hauptrunde', 'Spielort noch unbekannt',
  'Tabelle', 'Hauptrunde', '\t\tSp.\tS\tSnP\tU\tN\tTore\tDiff\tPkt.',
  '01.', 'SG Rotation', '7\t6\t0\t1\t0\t12 : 1\t11\t19',
  '02.', 'TC Blau-Weiss *', '7\t3\t0\t2\t2\t15 : 17\t-2\t11',
  '03.', 'ATV Leipzig', '6\t1\t0\t1\t4\t10 : 15\t-5\t4',
  'Tormaschine',
].join('\n');

test('Spielplan: Tabellenzeile der Mannschaft', () => {
  assert.deepEqual(readTable(PAGE, 'TC Blau-Weiss'), { platz: 2, von: 3, spiele: 7, punkte: 11, tore: '15:17' });
  assert.equal(readTable(PAGE, 'Gibt es nicht'), null);
});

test('Spielplan: Ergebnisse aus Sicht der Mannschaft, Uhrzeiten nicht als Ergebnis', () => {
  const m = readMatches(PAGE, 'TC Blau-Weiss');
  assert.equal(m.length, 4);
  assert.deepEqual(m[0], { datum: '2026-09-06T00:00', gegner: 'SG Rotation', heim: true, tore: '0:3' });
  assert.deepEqual(m[1], { datum: '2026-10-17T00:00', gegner: 'Osternienburger HC', heim: false, tore: '4:2' });
  assert.deepEqual(m[2], { datum: '2027-04-25T12:00', gegner: 'Osternienburger HC', heim: true });
  assert.equal(m[3].offen, true);
});

test('Spielplan: Zusammenfassung mit letztem Ergebnis und kommenden Spielen mit Uhrzeit', () => {
  const s = summarize(PAGE, 'TC Blau-Weiss', '2026-11-30');
  assert.equal(s.platz, 2);
  assert.equal(s.letztes.tore, '4:2');
  assert.deepEqual(s.naechste, [{ datum: '2027-04-25T12:00', gegner: 'Osternienburger HC', heim: true }]);
});

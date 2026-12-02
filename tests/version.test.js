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

test('Spielliste: lesen, kommende Spiele, Einladungen', async () => {
  const { parseMatches, upcoming, invitations, pickInvitation } = await import('../src/matches.js');
  const { spoken } = await import('../src/spoken.js');
  const list = parseMatches('Datum;Uhrzeit;Mannschaft;Gegner;Heim;Aussprache\n# Kommentar\n05.12.2026;14:30;Herren;BRC;ja;B R C\n06.12.2026;12:00;Damen;Wespen;nein;\nkaputt;;\n');
  assert.equal(list.length, 2);
  assert.deepEqual(list[0], { date: '2026-12-05', hour: 14, minute: 30, team: 'Herren', opponent: 'BRC', say: 'B R C', home: true });
  const now = new Date('2026-12-01T12:00:00');
  assert.equal(upcoming(list, now).length, 2);
  assert.equal(upcoming(list, new Date('2026-12-05T15:00:00')).length, 1);
  assert.equal(invitations(list[0])[0], 'Hey, wenn du am Samstag noch nichts vorhast: Besuch doch das Spiel unserer ersten Herren um 14:30 Uhr gegen BRC bei uns in der Halle. Das wird ein tolles Heimspiel – komm vorbei!');
  assert.match(invitations(list[0], true)[0], /gegen B R C/);
  assert.match(invitations(list[1])[0], /^Am Sonntag um 12 Uhr spielen unsere ersten Damen auswärts gegen Wespen/);
  assert.match(spoken('um 14:30 Uhr'), /um vierzehn Uhr dreißig/);
  assert.equal(spoken('um 12 Uhr'), 'um zwölf Uhr');
  assert.equal(pickInvitation(list, now, 0.35, () => 0.9), null);
  assert.ok(pickInvitation(list, now, 0.35, () => 0.1).say);
});

test('index.html trägt dieselbe Versionsnummer wie src/version.js', async () => {
  const { readFileSync } = await import('node:fs');
  const { VERSION } = await import('../src/version.js');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(html.match(/data-version="(\d+)"/)?.[1], String(VERSION));
});

test('Abzeichen-Bilder: dunkler Hintergrund wird vom Rand her durchsichtig, das Innere bleibt', async () => {
  const { clearBackground } = await import('../src/badgeart.js');
  const size = 5;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) data.set([5, 10, 26, 255], i * 4);
  data.set([255, 255, 255, 255], (2 * size + 2) * 4);          // weißer Punkt in der Mitte
  assert.equal(clearBackground(data, size), size * size - 1);
  assert.equal(data[(2 * size + 2) * 4 + 3], 255);
  assert.equal(data[3], 0);
});

test('Intro-Video: Grün wird durchsichtig, Haut und Jacke bleiben', async () => {
  const { keyGreen } = await import('../src/introvideo.js');
  const px = new Uint8ClampedArray([0, 255, 0, 255, 240, 200, 170, 255, 250, 250, 250, 255]);
  keyGreen(px);
  assert.equal(px[3], 0);
  assert.equal(px[7], 255);
  assert.equal(px[11], 255);
});

// Holt Tabellenstand und Spiele der ersten Mannschaften aus dem Verbandsspielplan und schreibt sie
// nach data/verein.json (für den Leerlauf-Bildschirm). Läuft täglich als GitHub-Aktion, von Hand:
//   npm run spielplan
// Die Verbandsseiten bauen ihre Tabellen erst im Browser auf; deshalb öffnet das Skript jede Seite
// einmal mit einem Browser (Playwright) und liest den sichtbaren Text – wie ein Besucher.
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { summarize } from './spielplan-lesen.js';

const TEAMS = [
  { name: '1. Damen', liga: 'Regionalliga Ost', seite: 'https://ohv.hockey.de/feldsaison/erwachsene/rl-damen', team: 'TC Blau-Weiss', staffel: null },
  { name: '1. Herren', liga: '2. Bundesliga Süd', seite: 'https://www.hockeybundesliga.de/match-center/2-bundesliga-1/herren', team: 'TC BW Berlin', staffel: 'Süd' },
];
const FILE = new URL('../data/verein.json', import.meta.url);

const { chromium } = createRequire(import.meta.url)('playwright');
const today = new Date().toISOString().slice(0, 10);
const old = JSON.parse(await readFile(FILE, 'utf8').catch(() => '{"teams":[]}'));

const browser = await chromium.launch();
const page = await browser.newPage();
const teams = [];
let fresh = 0;
for (const t of TEAMS) {
  const before = old.teams?.find((o) => o.name === t.name);
  let found = null;
  try {
    await page.goto(t.seite, { waitUntil: 'networkidle', timeout: 60000 });
    // richtige Staffel der Tabelle wählen, dann den ganzen Spielplan aufklappen
    if (t.staffel) {
      // der Reiter über der Tabelle (dasselbe Wort steht auch als Staffel-Angabe im Spielplan)
      await page.locator('.table-standings__tab-option', { hasText: t.staffel }).first().click({ timeout: 10000 });
      await page.waitForTimeout(2500);
    }
    await page.getByText('Alle Spiele', { exact: true }).first().click({ timeout: 10000 });
    await page.waitForTimeout(4000);
    found = summarize(await page.evaluate(() => document.body.innerText), t.team, today);
  } catch (err) {
    console.error(`${t.name}: Seite ließ sich nicht lesen (${err.message.split('\n')[0]})`);
  }
  if (found) fresh++;
  else console.error(`${t.name}: nichts gefunden – der alte Stand bleibt stehen`);
  // Nie einen guten Stand mit einem leeren überschreiben
  teams.push({ name: t.name, liga: t.liga, seite: t.seite, ...(found ?? before ?? { platz: null }) });
  console.log(t.name, JSON.stringify(found));
}
await browser.close();

if (!fresh) {
  console.error('Keine Seite lieferte Daten – data/verein.json bleibt unverändert.');
  process.exit(1);
}
const next = { stand: today, quelle: 'ohv.hockey.de und hockeybundesliga.de', teams };
// Nur schreiben, wenn sich außer dem Datum etwas geändert hat (sonst gäbe es jeden Tag eine leere Änderung)
if (JSON.stringify(next.teams) === JSON.stringify(old.teams)) console.log('Unverändert.');
else await writeFile(FILE, `${JSON.stringify(next, null, 2)}\n`);

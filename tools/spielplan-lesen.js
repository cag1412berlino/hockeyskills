// Liest aus dem Seitentext einer Liga-Seite des Verbands (hockey.de-Familie) Tabelle und Spiele einer
// Mannschaft heraus. Reine Textverarbeitung, damit sie sich ohne Browser testen lässt.

const DATE = /^(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)\s+(\d{2})\.(\d{2})\.(\d{4})$/;
const SCORE = /^(\d+) : (\d+)$/;             // „4 : 0“ – gespielt
const TIME = /^(\d{2}):(\d{2})$/;          // „15:00“ – angesetzt
const OPEN = /^--:--$/;                    // Uhrzeit noch offen

const clean = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);

/** Tabellenzeile der Mannschaft: { platz, von, spiele, punkte, tore } oder null. */
export function readTable(text, team) {
  const lines = clean(text);
  const start = lines.lastIndexOf('Tabelle');
  if (start < 0) return null;
  const rows = [];
  for (let i = start; i < lines.length - 2; i++) {
    if (!/^\d{2}\.$/.test(lines[i])) continue;
    const cells = lines[i + 2].split(/\t+/).map((c) => c.trim());
    if (cells.length < 8) continue;
    rows.push({ platz: Number(lines[i]), name: lines[i + 1].replace(/\s*\*+$/, ''), spiele: Number(cells[0]), tore: cells[5].replace(/\s/g, ''), punkte: Number(cells[7]) });
  }
  const row = rows.find((r) => r.name === team);
  if (!row || !Number.isFinite(row.punkte)) return null;
  return { platz: row.platz, von: rows.length, spiele: row.spiele, punkte: row.punkte, tore: row.tore };
}

/** Alle Spiele der Mannschaft: [{ datum, gegner, heim, tore? }], nach Datum sortiert. */
export function readMatches(text, team) {
  const lines = clean(text);
  const out = [];
  let day = null;
  for (let i = 1; i < lines.length - 1; i++) {
    const d = DATE.exec(lines[i]);
    if (d) { day = `${d[3]}-${d[2]}-${d[1]}`; continue; }
    if (!day) continue;
    const score = SCORE.exec(lines[i]), time = TIME.exec(lines[i]);
    if (!score && !time && !OPEN.test(lines[i])) continue;
    const home = lines[i - 1];
    // nach einem Ergebnis kann der Halbzeitstand folgen: überspringen
    let j = i + 1;
    while (j < lines.length && (SCORE.test(lines[j]) || /n\.\s?P\./i.test(lines[j]))) j++;
    const away = lines[j];
    if (home !== team && away !== team) { i = j; continue; }
    const heim = home === team;
    const game = { datum: `${day}T${time ? `${time[1]}:${time[2]}` : '00:00'}`, gegner: heim ? away : home, heim };
    if (score) game.tore = heim ? `${score[1]}:${score[2]}` : `${score[2]}:${score[1]}`;
    else if (!time) game.offen = true; // Uhrzeit steht noch nicht fest
    out.push(game);
    i = j;
  }
  return out.sort((a, b) => a.datum.localeCompare(b.datum));
}

/** Fasst zusammen, was der Leerlauf braucht: Tabelle, letztes Ergebnis, kommende Spiele mit Uhrzeit. */
export function summarize(text, team, today) {
  const table = readTable(text, team);
  const matches = readMatches(text, team);
  if (!table) return null;
  const played = matches.filter((m) => m.tore);
  const coming = matches.filter((m) => !m.tore && !m.offen && m.datum.slice(0, 10) >= today).slice(0, 4);
  return { ...table, letztes: played.at(-1) ?? null, naechste: coming.map(({ datum, gegner, heim }) => ({ datum, gegner, heim })) };
}

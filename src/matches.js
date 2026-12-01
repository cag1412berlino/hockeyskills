// Spiele der ersten Herren und ersten Damen: Die Liste steht in data/spiele.csv (eine Zeile je Spiel).
// Nach einer Übung lädt der Trainer ab und an zum nächsten Spiel ein, z. B. „Hey, wenn du am Samstag
// noch nichts vorhast: Besuch doch das Spiel unserer ersten Herren um 14:30 Uhr gegen BRC …“.
// Die Sätze werden vorab mit ElevenLabs aufgenommen (tools/stimme.js liest dieselbe Liste).
//
// Format von data/spiele.csv (Trennzeichen Semikolon oder Komma, erste Zeile = Überschriften):
//   Datum;Uhrzeit;Mannschaft;Gegner;Heim;Aussprache
//   06.12.2026;14:30;Herren;BRC;ja;B R C
// Mannschaft: Herren oder Damen. Heim: ja (bei uns in der Halle) oder nein (auswärts).
// Aussprache (freiwillig): wie die Stimme den Gegner sagen soll, z. B. „B R C“ für Buchstaben.

const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

/** Liest die CSV-Liste. Fehlerhafte Zeilen werden übersprungen. */
export function parseMatches(csv) {
  const rows = String(csv ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out = [];
  for (const row of rows) {
    const c = row.split(/[;,\t]/).map((x) => x.trim());
    const d = c[0]?.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/) ?? c[0]?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!d) continue; // Überschrift oder kaputte Zeile
    const [y, mo, da] = c[0].includes('-') ? [+d[1], +d[2], +d[3]] : [+d[3] < 100 ? 2000 + +d[3] : +d[3], +d[2], +d[1]];
    const t = c[1]?.match(/^(\d{1,2})[:.](\d{2})$/);
    if (!t) continue;
    const team = /dam/i.test(c[2] ?? '') ? 'Damen' : 'Herren';
    const opponent = c[3];
    if (!opponent) continue;
    const home = !/^(nein|n|auswärts|auswaerts|a|0|false)$/i.test(c[4] ?? 'ja');
    out.push({
      date: `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`,
      hour: +t[1], minute: +t[2], team, opponent, say: c[5] || opponent, home,
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.hour - b.hour || a.minute - b.minute);
}

/** Anstoß als Date (Ortszeit). */
export const kickoff = (m) => new Date(`${m.date}T${String(m.hour).padStart(2, '0')}:${String(m.minute).padStart(2, '0')}:00`);

/** Spiele, die noch kommen – höchstens `days` Tage im Voraus (damit „am Samstag“ eindeutig ist). */
export function upcoming(list, now = new Date(), days = 7) {
  return list.filter((m) => { const k = kickoff(m); return k > now && k - now <= days * 86400000; });
}

/** Wochentag eines Spiels. */
export const weekday = (m) => WEEKDAYS[kickoff(m).getDay()];

export const clock = (m) => (m.minute ? `${m.hour}:${String(m.minute).padStart(2, '0')} Uhr` : `${m.hour} Uhr`);

/**
 * Die Einladungen zu einem Spiel. say = true: mit der Aussprache des Gegners (für die Stimme),
 * sonst mit seinem Namen (zum Anzeigen). Liefert mehrere Fassungen zur Abwechslung.
 */
export function invitations(m, say = false) {
  const wd = WEEKDAYS[kickoff(m).getDay()];
  const opp = say ? m.say : m.opponent;
  const team = `ersten ${m.team}`;
  if (m.home) {
    return [
      `Hey, wenn du am ${wd} noch nichts vorhast: Besuch doch das Spiel unserer ${team} um ${clock(m)} gegen ${opp} bei uns in der Halle. Das wird ein tolles Heimspiel – komm vorbei!`,
      `Am ${wd} um ${clock(m)} spielen unsere ${team} zu Hause gegen ${opp}. Komm mit deiner Familie vorbei und feuere sie an!`,
    ];
  }
  return [
    `Am ${wd} um ${clock(m)} spielen unsere ${team} auswärts gegen ${opp}. Drück ihnen ganz fest die Daumen!`,
  ];
}

/**
 * Ab und zu eine Einladung zum nächsten Spiel: Liefert { show, say } oder null.
 * chance = Wahrscheinlichkeit je Ergebnis, rnd = Zufall (für Tests).
 */
export function pickInvitation(list, now = new Date(), chance = 0.35, rnd = Math.random) {
  const next = upcoming(list, now);
  if (!next.length || rnd() > chance) return null;
  const m = next[Math.floor(rnd() * next.length)];
  const i = Math.floor(rnd() * invitations(m).length);
  return { show: shortInvitation(m), say: invitations(m, true)[i], match: m };
}

/** Kurzfassung für die Sprechblase (eine Zeile). */
export function shortInvitation(m) {
  const wd = WEEKDAYS[kickoff(m).getDay()];
  return m.home
    ? `${wd}, ${clock(m)}: Erste ${m.team} gegen ${m.opponent} – Heimspiel, komm vorbei!`
    : `${wd}, ${clock(m)}: Erste ${m.team} auswärts gegen ${m.opponent} – Daumen drücken!`;
}

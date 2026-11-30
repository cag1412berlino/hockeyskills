// Leerlauf: Rollt im Menü 20 Sekunden lang kein Ball, zeigt das Feld das Vereinslogo, das nächste
// Spiel und den Tabellenstand der ersten Mannschaften. Sobald sich ein Ball bewegt, ist das Menü
// wieder da. Die Daten stehen in data/verein.json (Stand und Quelle werden mit angezeigt).
import { text, title, caption, mascot, bubble } from './ui.js';
import { pauseLight } from './colorguard.js';

export const IDLE_AFTER = 20; // Sekunden ohne Ballbewegung im Menü

let club = null;
/** Lädt die Vereinsdaten einmal; fehlt die Datei, zeigt der Leerlauf nur Logo und Einladung. */
export function loadClub() {
  return fetch('data/verein.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { club = d; })
    .catch(() => { club = null; });
}

const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const clock = (d) => (d.getMinutes() ? `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')} Uhr` : `${d.getHours()} Uhr`);

/**
 * Das Spiel für die große Ankündigung: das nächste Heimspiel, sonst das nächste Spiel überhaupt.
 * Liefert { team, game, date } oder null. now lässt sich für Tests vorgeben.
 */
export function nextMatch(data, now = new Date()) {
  const all = (data?.teams ?? []).flatMap((team) => (team.naechste ?? []).map((game) => ({ team, game, date: new Date(game.datum) })))
    .filter((m) => !Number.isNaN(m.date.getTime()) && m.date >= now)
    .sort((a, b) => a.date - b.date);
  return all.find((m) => m.game.heim) ?? all[0] ?? null;
}

/** Die zwei Zeilen der Ankündigung, z. B. „Samstag, 14 Uhr“ und „1. Damen zu Hause – kommt vorbei!“. */
export function announcement(match, now = new Date()) {
  if (!match) return null;
  const { team, game, date } = match;
  const days = Math.floor((new Date(date).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);
  const day = days === 0 ? 'Heute' : days === 1 ? 'Morgen' : days < 7 ? WEEKDAYS[date.getDay()] : `${WEEKDAYS[date.getDay()]}, ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
  return [
    `${day}, ${clock(date)}`,
    game.heim ? `${team.name} zu Hause – kommt vorbei!` : `${team.name} auswärts bei ${game.gegner}`,
  ];
}

/** Zählt im Menü die Zeit ohne Ballbewegung. update() liefert true, sobald der Leerlauf dran ist. */
export class IdleWatch {
  constructor() { this.still = 0; this.last = null; }
  update(dt, ball) {
    const moved = ball.visible && this.last && Math.hypot(ball.x - this.last.x, ball.y - this.last.y) > 12;
    if (moved || (ball.visible && !this.last)) this.still = 0;
    else this.still += dt;
    if (moved || !this.last || !ball.visible) this.last = ball.visible ? { x: ball.x, y: ball.y } : null;
    return this.still >= IDLE_AFTER;
  }
}

export class IdleScene {
  constructor(app) {
    this.app = app;
    this.time = 0;
    this.start = null; // wo der Ball beim Start lag (ein ruhender Ball weckt nicht)
  }
  get field() { return this.app.engine.field; }

  update(dt, ball) {
    this.time += dt;
    if (this.time < 0.5) { this.start = ball.visible ? { x: ball.x, y: ball.y } : null; return; }
    const woke = ball.visible && (!this.start || Math.hypot(ball.x - this.start.x, ball.y - this.start.y) > 40);
    if (woke) this.app.menu();
    else if (!ball.visible) this.start = null;
  }
  onClick() { this.app.menu(); }

  draw(ctx) {
    const { w, h } = this.field;
    const logo = this.app.logo;
    const lines = announcement(nextMatch(club));
    const teams = club?.teams ?? [];
    // Logo groß oben in der Mitte
    if (logo) {
      const size = 250, k = size / Math.max(logo.width, logo.height);
      ctx.drawImage(logo, w / 2 - (logo.width * k) / 2, 40, logo.width * k, logo.height * k);
    }
    // Ankündigung
    if (lines) {
      title(ctx, lines[0], w / 2, 372, w > 1200 ? 92 : 64, '#fff');
      text(ctx, lines[1], w / 2, 462, w > 1200 ? 46 : 32, '#fff', 'center', 0, 600);
    } else {
      title(ctx, 'TC Blau-Weiss 1899', w / 2, 400, w > 1200 ? 84 : 58, '#fff');
    }
    // Tabellenstand: je Mannschaft ein blauer Aufnäher mit Naht
    const n = teams.length;
    const gap = 40, pw = Math.min(620, (w - 120 - gap * (n - 1)) / Math.max(1, n)), ph = 250, top = 540;
    teams.forEach((t, i) => {
      const x = w / 2 - (n * pw + (n - 1) * gap) / 2 + i * (pw + gap);
      pauseLight(() => {
        ctx.beginPath();
        ctx.roundRect(x, top, pw, ph, 28);
        ctx.fillStyle = 'hsl(222 85% 40%)';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(x + 16, top + 16, pw - 32, ph - 32, 16);
        ctx.setLineDash([18, 12]);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.setLineDash([]);
        text(ctx, t.name, x + 44, top + 62, 44, '#fff', 'left', 0, 600);
        text(ctx, t.liga, x + 44, top + 108, 26, '#fff', 'left', 0, 500);
        text(ctx, `${t.platz}.`, x + 44, top + 182, 86, '#fff', 'left', 0, 600);
        ctx.font = `600 86px Fredoka, sans-serif`;
        const nx = x + 44 + ctx.measureText(`${t.platz}.`).width + 18;
        text(ctx, `von ${t.von} Mannschaften`, nx, top + 166, 28, '#fff', 'left', 0, 500);
        text(ctx, `${t.punkte} Punkte · ${t.spiele} Spiele`, nx, top + 204, 28, '#fff', 'left', 0, 500);
        if (t.letztes) text(ctx, `${t.letztes.heim ? 'Heim' : 'Auswärts'} ${t.letztes.tore} gegen ${t.letztes.gegner}`, x + pw - 44, top + 62, 26, '#fff', 'right', 0, 500);
      });
    });
    if (club?.stand) {
      const [y, m, d] = club.stand.split('-');
      caption(ctx, `Stand ${Number(d)}.${Number(m)}.${y} · ${club.quelle ?? ''}`, w / 2, top + ph + 44, 22, '#fff', 'center');
    }
    // Einladung zum Spielen
    mascot(ctx, 76, h - 82, 62, 'happy', this.time, null);
    bubble(ctx, 'Roll den Ball ins Feld – dann geht’s los!', 150, h - 100, 28);
  }
}

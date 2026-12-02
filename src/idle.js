// Leerlauf: Rollt im Menü 20 Sekunden lang kein Ball, zeigt das Feld das Vereinslogo, das nächste
// Spiel und den Tabellenstand der ersten Mannschaften. Sobald sich ein Ball bewegt, ist das Menü
// wieder da. Das nächste Spiel kommt aus data/spiele.csv (derselbe Spielplan wie für die Einladungen),
// der Tabellenstand aus data/verein.json (Stand und Quelle werden mit angezeigt).
import { text, title, caption, bubble } from './ui.js';
import { coachFigure } from './coachfigure.js';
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

/** Spielplan aus data/spiele.csv (parseMatches) in die Form von verein.json bringen, für nextMatch(). */
export function scheduleData(matches) {
  const teams = ['Herren', 'Damen'].map((t) => ({
    name: `1. ${t}`,
    naechste: (matches ?? []).filter((m) => m.team === t).map((m) => ({
      datum: `${m.date}T${String(m.hour).padStart(2, '0')}:${String(m.minute).padStart(2, '0')}`,
      gegner: m.opponent,
      heim: m.home,
    })),
  }));
  return { teams };
}

/** Die zwei Zeilen der Ankündigung, z. B. „Samstag, 14 Uhr“ und „1. Damen zu Hause – kommt vorbei!“. */
export function announcement(match, now = new Date()) {
  if (!match) return null;
  const { team, game, date } = match;
  const days = Math.floor((new Date(date).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);
  const day = days === 0 ? 'Heute' : days === 1 ? 'Morgen' : days < 7 ? WEEKDAYS[date.getDay()] : `${WEEKDAYS[date.getDay()]}, ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
  return [
    `${day}, ${clock(date)}`,
    game.heim ? `${team.name} gegen ${game.gegner} – bei uns in der Halle, kommt vorbei!` : `${team.name} auswärts bei ${game.gegner}`,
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
    // Nur der aktuelle Spielplan (spiele.csv); ohne Datei der aus verein.json
    const plan = this.app.matches;
    const lines = announcement(nextMatch(plan ? scheduleData(plan) : club));
    const teams = club?.teams ?? [];
    // Zwei Bilder im Wechsel, damit jedes groß sein kann: erst die Ankündigung, dann der Tabellenstand
    const both = !!lines && teams.length > 0;
    const showTables = both ? Math.floor(this.time / 9) % 2 === 1 : teams.length > 0 && !lines;
    if (!showTables) {
      if (logo) {
        const size = 380, k = size / Math.max(logo.width, logo.height);
        ctx.drawImage(logo, w / 2 - (logo.width * k) / 2, 60, logo.width * k, logo.height * k);
      }
      if (lines) {
        title(ctx, lines[0], w / 2, 540, w > 1200 ? 116 : 76, '#fff');
        // so groß, dass die Zeile ins Feld passt
        ctx.font = '600 100px Fredoka, sans-serif';
        const fit = Math.floor((100 * (w - 100)) / ctx.measureText(lines[1]).width);
        text(ctx, lines[1], w / 2, 650, Math.min(w > 1200 ? 58 : 38, fit), '#fff', 'center', 0, 600);
      } else {
        title(ctx, 'TC Blau-Weiss 1899', w / 2, 560, w > 1200 ? 96 : 62, '#fff');
      }
    } else {
      if (logo) {
        const size = 170, k = size / Math.max(logo.width, logo.height);
        ctx.drawImage(logo, w / 2 - (logo.width * k) / 2, 30, logo.width * k, logo.height * k);
      }
      // die Tafeln so groß, wie das Feld es zulässt
      const n0 = teams.length, base = n0 * Math.min(620, (w - 120 - 40 * (n0 - 1)) / n0) + 40 * (n0 - 1);
      const zoom = Math.min(1.3, (w - 70) / base);
      ctx.save();
      ctx.translate(w / 2, 240);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -520);
    // Tabellenstand: je Mannschaft eine blaue Tafel
      const n = teams.length;
      const gap = 40, pw = Math.min(620, (w - 120 - gap * (n - 1)) / Math.max(1, n)), ph = 290, top = 520;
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
          text(ctx, t.name, x + 44, top + 62, 44, '#fff', 'left', 0, 600);
          text(ctx, t.liga, x + 44, top + 108, 26, '#fff', 'left', 0, 500);
          text(ctx, `${t.platz}.`, x + 44, top + 182, 86, '#fff', 'left', 0, 600);
          ctx.font = `600 86px Fredoka, sans-serif`;
          const nx = x + 44 + ctx.measureText(`${t.platz}.`).width + 18;
          text(ctx, `von ${t.von} Mannschaften`, nx, top + 166, 28, '#fff', 'left', 0, 500);
          text(ctx, `${t.punkte} Punkte · ${t.spiele} Spiele`, nx, top + 204, 28, '#fff', 'left', 0, 500);
          if (t.letztes) text(ctx, `Zuletzt ${t.letztes.tore} ${t.letztes.heim ? 'gegen' : 'bei'} ${t.letztes.gegner}`, x + 44, top + 246, 26, '#fff', 'left', 0, 500);
        });
      });
      if (club?.stand) {
        const [y, m, d] = club.stand.split('-');
        caption(ctx, `Stand ${Number(d)}.${Number(m)}.${y} · ${club.quelle ?? ''}`, w / 2, top + ph + 44, 22, '#fff', 'center');
      }
      ctx.restore();
    }
    // Einladung zum Spielen
    // Der Trainer lädt ein: zeigt aufs Feld, spricht, und winkt alle paar Sekunden mit einer Geste
    const invite = 'Roll den Ball ins Feld – dann geht’s los!';
    coachFigure.sayOnce(invite, 'zeigt', 1.6);
    const beat = Math.floor(this.time / 9);
    if (beat > 0 && beat !== this.beat) coachFigure.react(beat % 2 ? 'klatschen' : 'zeigt', 1.6);
    this.beat = beat;
    coachFigure.draw(ctx, 118, h, 470, { crop: 0.56 });
    bubble(ctx, invite, 248, h - 96, 28);
  }
}

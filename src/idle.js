// Leerlauf: Rollt im Menü 20 Sekunden lang kein Ball, zeigt das Feld das Vereinslogo und das nächste
// Spiel der ersten Mannschaften. Sobald sich ein Ball bewegt, ist das Menü wieder da. Das Spiel kommt
// aus data/spiele.csv (derselbe Spielplan wie für die Einladungen).
import { english, tr } from './i18n.js';
import { text, title, bubble } from './ui.js';
import { coachFigure } from './coachfigure.js';

export const IDLE_AFTER = 20; // Sekunden ohne Ballbewegung im Menü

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

/** Spielplan aus data/spiele.csv (parseMatches) als Mannschaften mit ihren nächsten Spielen, für nextMatch(). */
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
  const day = days === 0 ? 'Heute' : days === 1 ? 'Morgen' : days < 7 ? WEEKDAYS[date.getDay()]
    : english ? `${tr(WEEKDAYS[date.getDay()])}, ${tr(MONTHS[date.getMonth()])} ${date.getDate()}` // Saturday, December 13
    : `${WEEKDAYS[date.getDay()]}, ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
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
    const lines = announcement(nextMatch(scheduleData(this.app.matches)));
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

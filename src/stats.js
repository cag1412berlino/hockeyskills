// Statistik eines Spielers auf dem Boden: große Zahlen, die man vom Stehen aus lesen kann.
// Erreichbar über das Profil (Kreis mit dem Anfangsbuchstaben, dann der Balken-Knopf).
import { DwellButton, icons, text, title, caption } from './ui.js';
import { ButtonScene } from './scenebase.js';
import { analyze, rankOf } from './profile.js';

/** Balken-Symbol für den Statistik-Knopf. */
export function barsIcon(ctx, r) {
  ctx.fillStyle = '#fff';
  [[-0.34, 0.3], [-0.08, 0.52], [0.18, 0.78]].forEach(([x, h]) => {
    ctx.beginPath();
    ctx.roundRect(x * r, r * 0.36 - h * r, r * 0.17, h * r, r * 0.04);
    ctx.fill();
  });
}

export class StatsScene extends ButtonScene {
  layout() {
    this.buttons = [new DwellButton({ x: 90, y: 920, r: 54, icon: icons.back, onActivate: this.act(() => this.app.profileScene()) })];
    const { app } = this;
    const a = analyze(app.profile, app.games, app.today());
    const t = a.totals;
    const fav = [...a.perGame].sort((x, y) => y.rounds.length - x.rounds.length)[0];
    const up = [...a.perGame].filter((g) => g.gain != null).sort((x, y) => y.gain - x.gain)[0];
    this.tiles = [
      [t.days, 'Trainingstage'],
      [t.streak, 'Tage in Folge'],
      [t.rounds, 'Runden'],
      [t.stars, 'Sterne'],
      [t.hits || '–', 'Wechsel und Treffer'],
      [t.topSpeed ? String(t.topSpeed).replace('.', ',') : '–', 'km/h schnellster Ball'],
      [t.maxMult > 1 ? `x${t.maxMult}` : '–', 'längste Serie'],
      [t.minutes, 'Minuten gespielt'],
    ];
    this.lines = [
      fav ? `Lieblingsübung: ${fav.game.name} (${fav.rounds.length} Runden)` : 'Noch keine Übung gespielt – los geht’s!',
      up && up.gain > 0 ? `Am meisten verbessert: ${up.game.name} (+${up.gain} %)` : null,
    ].filter(Boolean);
    // die letzten sieben Tage
    const week = a.weeks.flat().filter((d) => !d.future).slice(-7);
    this.week = week.map((d) => ({ day: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(`${d.date}T12:00:00`).getDay()], played: d.rounds > 0 }));
    app.voice.say(`${app.profile.name}: ${t.days} Trainingstage, ${t.rounds} Runden, ${t.stars} Sterne.`);
  }

  draw(ctx) {
    const { w } = this.field;
    const p = this.app.profile;
    title(ctx, p.name, w / 2, 86, 72, '#fff');
    caption(ctx, rankOf(p.xp).name, w / 2, 150, 26, '#fff', 'center');
    // acht Kennzahlen in zwei Reihen
    const cols = 4, cw = Math.min(360, (w - 80) / cols);
    this.tiles.forEach(([value, label], i) => {
      const x = w / 2 + ((i % cols) - (cols - 1) / 2) * cw, y = 290 + Math.floor(i / cols) * 190;
      const str = typeof value === 'number' ? value.toLocaleString('de-DE') : String(value);
      text(ctx, str, x, y, str.length > 6 ? 62 : 86, '#fff', 'center', 0, 600);
      text(ctx, label, x, y + 66, 25, '#fff', 'center', 0, 500);
    });
    // die letzten sieben Tage: gefüllter Kreis = gespielt
    const dx = 96, x0 = w / 2 - ((this.week.length - 1) * dx) / 2;
    this.week.forEach((d, i) => {
      const x = x0 + i * dx;
      ctx.beginPath();
      ctx.arc(x, 690, 28, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      if (d.played) { ctx.fillStyle = '#ffffff'; ctx.fill(); }
      text(ctx, d.day, x, 742, 24, '#fff', 'center', 0, 500);
    });
    this.lines.forEach((line, i) => text(ctx, line, w / 2, 820 + i * 46, 30, '#fff', 'center', 0, 500));
    super.draw(ctx);
  }
}

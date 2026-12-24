// Statistik eines Spielers auf dem Boden: große Zahlen, die man vom Stehen aus lesen kann.
// Erreichbar über das Profil (Kreis mit dem Anfangsbuchstaben, dann der Balken-Knopf).
import { DwellButton, icons, text, title, caption, star } from './ui.js';
import { ButtonScene } from './scenebase.js';
import { analyze, rankOf } from './profile.js';
import { drawSprite } from './sprites.js';
import { pauseLight } from './colorguard.js';
import { coachFigure } from './coachfigure.js';

const springIn = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.cos(k * Math.PI * 4.5) * Math.exp(-k * 6)); // federt ein
const easeOut = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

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
    // [Zahl, Beschriftung, Figur, Nachkommastellen]
    this.tiles = [
      [t.days, 'Trainingstage', 'bullseye'],
      [t.streak, 'Tage in Folge', 'fire'],
      [t.rounds, 'Runden', 'ball'],
      [t.stars, 'Sterne', 'star'],
      [t.hits, 'Wechsel und Treffer', 'post-gold'],
      [t.touches, 'Ballkontakte', 'orb'],
      [t.topSpeed, 'km/h schnellster Ball', 'rocket', 1],
      [t.minutes, 'Minuten gespielt', 'clock'],
    ];
    this.lines = [
      fav ? `Lieblingsübung: ${fav.game.name} (${fav.rounds.length} Runden)` : 'Noch keine Übung gespielt – los geht’s!',
      up && up.gain > 0 ? `Am meisten verbessert: ${up.game.name} (+${up.gain} %)` : null,
    ].filter(Boolean);
    // die letzten sieben Tage
    const week = a.weeks.flat().filter((d) => !d.future).slice(-7);
    this.week = week.map((d) => ({ day: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(`${d.date}T12:00:00`).getDay()], played: d.rounds > 0 || d.seconds > 0 }));
    app.voice.say('Schau mal, was du schon alles geschafft hast!');
  }

  draw(ctx) {
    const { w } = this.field;
    const p = this.app.profile;
    const T = this.time;
    // Name fällt sanft herein, Rang darunter
    ctx.save();
    ctx.globalAlpha = easeOut(T / 0.5);
    title(ctx, p.name, w / 2, 86 - 30 * (1 - easeOut(T / 0.5)), 72, '#fff');
    caption(ctx, rankOf(p.xp).name, w / 2, 150, 26, '#fff', 'center');
    ctx.restore();
    // acht Kennzahlen als Karten: nacheinander hereinfedern, die Zahlen zählen hoch, die Figur wippt
    const cols = 4, cw = Math.min(380, (w - 80) / cols), ch = 170;
    this.tiles.forEach(([value, label, sprite, digits = 0], i) => {
      const x = w / 2 + ((i % cols) - (cols - 1) / 2) * cw, y = 300 + Math.floor(i / cols) * 196;
      const k = springIn((T - 0.25 - i * 0.09) / 0.7);
      if (k <= 0) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      pauseLight(() => {
        ctx.beginPath();
        ctx.roundRect(-cw / 2 + 12, -ch / 2, cw - 24, ch, 26);
        ctx.fillStyle = 'hsl(222 70% 22%)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.stroke();
      });
      const bob = Math.sin(T * 2.4 + i) * 5;
      drawSprite(ctx, sprite, -cw / 2 + 58, -ch / 2 + 8 + bob, 82, { rot: Math.sin(T * 1.7 + i) * 0.12 });
      const has = value != null && value !== 0 && !Number.isNaN(value);
      const count = has ? value * easeOut((T - 0.5 - i * 0.09) / 1.3) : 0;
      const str = !has ? '–' : count.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
      text(ctx, str, 0, -6, str.length > 6 ? 60 : 80, '#fff', 'center', 0, 600);
      text(ctx, label, 0, 56, 24, '#fff', 'center', 0, 500);
      ctx.restore();
    });
    // die letzten sieben Tage: Kreise füllen sich nacheinander, gespielte Tage bekommen einen Stern
    const dx = 96, x0 = w / 2 - ((this.week.length - 1) * dx) / 2;
    this.week.forEach((d, i) => {
      const x = x0 + i * dx;
      const k = springIn((T - 1.1 - i * 0.12) / 0.6);
      if (k <= 0) return;
      const today = i === this.week.length - 1;
      ctx.save();
      ctx.translate(x, 710);
      ctx.scale(k, k);
      if (today) {
        ctx.beginPath();
        ctx.arc(0, 0, 36 + Math.sin(T * 4) * 3, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      if (d.played) {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        star(ctx, 0, 0, 15, 'hsl(222 70% 22%)', Math.sin(T * 2 + i) * 0.2);
      }
      ctx.restore();
      text(ctx, d.day, x, 764, 24, '#fff', 'center', 0, 500);
    });
    this.lines.forEach((line, i) => {
      const k = easeOut((T - 1.9 - i * 0.25) / 0.5);
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha = k;
      text(ctx, line, w / 2, 846 + i * 46 + 20 * (1 - k), 30, '#fff', 'center', 0, 500);
      ctx.restore();
    });
    // Robin freut sich mit
    if (!this.reacted && T > 0.8) { coachFigure.react('klatschen', 2.2); this.reacted = true; }
    coachFigure.draw(ctx, w - 150, 1000, 380, { crop: 0.5 });
    super.draw(ctx);
  }
}

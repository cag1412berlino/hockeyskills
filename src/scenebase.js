// Gemeinsame Grundlage aller Bildschirme: Button-Szene, Raster, Sterne-Wertung.
import { DwellButton, updateButtons, clickButtons, text } from './ui.js';
import { withInk, pauseLight } from './colorguard.js';

export const LEVEL_NAMES = ['Leicht', 'Mittel', 'Schwer'];
export const SPEEDS = [{ name: 'Langsam', factor: 0.65 }, { name: 'Normal', factor: 1 }, { name: 'Schnell', factor: 1.45 }];

/** Schlüssel für den Bestwert einer Übung: je Stufe und Tempo getrennt. */
export const scoreKey = (app, game, level) => `${game.scoreId ?? game.id}:${level}:${app.config.speed}`;

/** Die drei Sterne-Schwellen einer Übung auf einer Stufe (für die volle Rundenlänge). */
export function thresholds(game, level) {
  const m = game.medals?.[level - 1];
  return Array.isArray(m) ? m : [];
}

/** Wie viele der drei Sterne eine Punktzahl wert ist. Bei kürzeren Runden sinken die Schwellen mit. */
export function medals(game, score, level, seconds = game.duration ?? 60) {
  const k = seconds / (game.duration ?? 60);
  return thresholds(game, level).filter((m) => score >= m * k).length;
}

/** Bildschirm, der aus Buttons besteht. */
export class ButtonScene {
  constructor(app) {
    this.app = app;
    this.buttons = [];
    this.time = 0;
  }
  get field() { return this.app.engine.field; }
  update(dt, ball) {
    this.time += dt;
    this.look = ball.visible ? { x: ball.x, y: ball.y } : null;
    updateButtons(this.buttons, dt, ball);
  }
  onClick(x, y) { clickButtons(this.buttons, x, y); }
  /**
   * Knöpfe federn beim Öffnen nacheinander herein und atmen danach ganz leicht (der Knopf unter dem
   * Ball bleibt ruhig, damit man gut zielen kann).
   */
  draw(ctx) {
    this.buttons.forEach((b, i) => {
      const t = (this.time - 0.035 * Math.min(i, 12)) / 0.5;
      if (t <= 0) return;
      const pop = t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 3) * Math.exp(-t * 5.5);
      const s = pop * (b.under || b.progress > 0 ? 1 : 1 + 0.012 * Math.sin(this.time * 2.2 + i * 0.8));
      if (Math.abs(s - 1) < 0.001) { b.draw(ctx); return; }
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(s, s);
      ctx.translate(-b.x, -b.y);
      b.draw(ctx);
      ctx.restore();
    });
  }
  /** Spielt den Auswahl-Ton und führt dann die Aktion aus. */
  act(fn) {
    return () => { this.app.sound.select(); fn(); };
  }
  /** Langsam pulsierende Deckkraft für Hinweistexte. */
  pulse() { return 0.8 + 0.2 * Math.sin(this.time * 4); }
}

/**
 * Ordnet Buttons in einem Raster an: bis vier in zwei Spalten, bis sechs in drei, sonst in vier
 * (oder in cols Spalten, wenn angegeben).
 * make(item, x, y, r, index) baut den einzelnen Button. Die letzte Reihe wird mittig gesetzt.
 */
export function grid(items, w, make, cols = null) {
  const n = items.length;
  // Breites Feld (ganze Projektionsfläche): bis fünf in einer Reihe, mehr in zwei Reihen
  cols ??= w > 1400 ? (n <= 5 ? n : Math.ceil(n / 2)) : n <= 4 ? Math.min(2, n) : n <= 6 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  const cell = w / cols;
  // Zwei Reihen mit je fünf Kreisen: etwas kleiner und enger, damit die Beschriftung der oberen Reihe
  // nicht an die untere stößt und unten Platz für den Trainer bleibt
  const dense = rows === 2 && cols >= 5;
  const step = rows > 2 ? 222 : dense ? 310 : 320;
  const r = rows > 2 ? 66 : rows > 1 ? Math.min(dense ? 96 : 112, cell * (cols >= 5 ? 0.36 : 0.32)) : Math.min(150, cell * 0.3);
  return items.map((item, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const x = w / 2 + ((i % cols) - (inRow - 1) / 2) * cell;
    const y = rows > 2 ? 325 + row * step : rows > 1 ? 355 + row * step : 520;
    const b = make(item, x, y, r, i);
    if (b) b.maxLabel = cell - 18; // längere Namen brechen um
    return b;
  });
}

export { DwellButton };

/** Symbol aus dem ersten Buchstaben eines Namens (für Spieler-Knöpfe). */
/** Trikot eines Spielers als Symbol: blau oder weiss, mit Rückennummer (ohne Nummer: Anfangsbuchstabe). */
export const jersey = (p) => (ctx, r) => withInk(null, () => pauseLight(() => {
  const u = r * 0.72;
  const blue = p?.kit !== 'weiss';
  const fill = blue ? '#1f5fbf' : '#ffffff', edge = blue ? '#ffffff' : '#1f5fbf';
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-0.3 * u, -0.8 * u);
  ctx.quadraticCurveTo(0, -0.5 * u, 0.3 * u, -0.8 * u);
  for (const [x, y] of [[0.8, -0.6], [1.08, -0.08], [0.68, 0.08], [0.64, 0.88], [-0.64, 0.88], [-0.68, 0.08], [-1.08, -0.08], [-0.8, -0.6]]) ctx.lineTo(x * u, y * u);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, u * 0.08);
  ctx.strokeStyle = edge;
  ctx.stroke();
  ctx.restore();
  const label = p?.number ? String(p.number) : (p?.name?.[0] ?? '?').toUpperCase();
  text(ctx, label, 0, u * 0.22, u * (label.length > 1 ? 0.78 : 0.92), edge, 'center', 0);
}));

export const initial = (name) => (ctx, r) => text(ctx, (name[0] ?? '?').toUpperCase(), 0, r * 0.06, r * 1.1, '#fff', 'center', 0);

// Gemeinsame Grundlage aller Bildschirme: Button-Szene, Raster, Sterne-Wertung.
import { DwellButton, updateButtons, clickButtons, text } from './ui.js';
import { withInk, pauseLight } from './colorguard.js';
import { theme } from './draw.js';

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

/**
 * Trikot eines Spielers als Symbol, von hinten gesehen: blau oder weiss, mit Rundkragen, abgesetzten
 * Ärmeln, der Diagonale aus dem Vereinslogo, dem Namen über der Rückennummer und etwas Licht und
 * Schatten. Ohne Nummer steht der Anfangsbuchstabe groß in der Mitte.
 */
export const jersey = (p) => (ctx, r) => withInk(null, () => pauseLight(() => {
  const u = r * 0.74;
  const blue = p?.kit !== 'weiss';
  const C = blue
    ? { top: '#3a7fe0', bottom: '#1647a0', trim: '#ffffff', line: '#0d2f6e', ink: '#ffffff', sash: 'rgba(255,255,255,0.16)' }
    : { top: '#ffffff', bottom: '#dfe7f5', trim: '#1f5fbf', line: '#1f5fbf', ink: '#1f5fbf', sash: 'rgba(31,95,191,0.12)' };
  // Umriss: Schultern, schräge Ärmel, leicht taillierter Körper, gerundeter Saum
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(-0.3 * u, -0.82 * u);
    ctx.quadraticCurveTo(0, -0.66 * u, 0.3 * u, -0.82 * u); // Kragen hinten
    ctx.lineTo(0.72 * u, -0.66 * u);
    ctx.quadraticCurveTo(0.9 * u, -0.58 * u, 1.02 * u, -0.32 * u);
    ctx.lineTo(1.1 * u, -0.1 * u);
    ctx.lineTo(0.7 * u, 0.04 * u); // Ärmelende
    ctx.quadraticCurveTo(0.6 * u, 0.4 * u, 0.66 * u, 0.86 * u);
    ctx.quadraticCurveTo(0, 0.96 * u, -0.66 * u, 0.86 * u); // Saum
    ctx.quadraticCurveTo(-0.6 * u, 0.4 * u, -0.7 * u, 0.04 * u);
    ctx.lineTo(-1.1 * u, -0.1 * u);
    ctx.lineTo(-1.02 * u, -0.32 * u);
    ctx.quadraticCurveTo(-0.9 * u, -0.58 * u, -0.72 * u, -0.66 * u);
    ctx.closePath();
  };
  ctx.save();
  // weicher Schatten unter dem Trikot
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0.95 * u, 0.62 * u, 0.09 * u, 0, 0, Math.PI * 2); ctx.fill();
  shape();
  const g = ctx.createLinearGradient(-u, -u, u, u);
  g.addColorStop(0, C.top);
  g.addColorStop(1, C.bottom);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Diagonale aus dem Vereinslogo, ganz zart
  ctx.fillStyle = C.sash;
  ctx.beginPath();
  ctx.moveTo(-1.2 * u, 0.5 * u); ctx.lineTo(-1.2 * u, 0.12 * u); ctx.lineTo(1.2 * u, -0.95 * u); ctx.lineTo(1.2 * u, -0.57 * u);
  ctx.closePath(); ctx.fill();
  // Ärmelbündchen in der Gegenfarbe
  ctx.strokeStyle = C.trim;
  ctx.lineWidth = 0.1 * u;
  for (const s of [1, -1]) {
    ctx.beginPath(); ctx.moveTo(s * 1.16 * u, -0.2 * u); ctx.lineTo(s * 0.7 * u, -0.03 * u); ctx.stroke();
  }
  // Ärmelnaht
  ctx.strokeStyle = blue ? 'rgba(255,255,255,0.28)' : 'rgba(31,95,191,0.25)';
  ctx.lineWidth = Math.max(1, 0.03 * u);
  for (const s of [1, -1]) {
    ctx.beginPath(); ctx.moveTo(s * 0.62 * u, -0.7 * u); ctx.quadraticCurveTo(s * 0.6 * u, -0.3 * u, s * 0.7 * u, 0.04 * u); ctx.stroke();
  }
  // Licht von oben links
  const shine = ctx.createRadialGradient(-0.4 * u, -0.55 * u, 0, -0.4 * u, -0.55 * u, 1.1 * u);
  shine.addColorStop(0, 'rgba(255,255,255,0.28)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(-1.2 * u, -1.2 * u, 2.4 * u, 2.4 * u);
  ctx.restore();
  // Rundkragen
  ctx.strokeStyle = C.trim;
  ctx.lineWidth = 0.09 * u;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-0.3 * u, -0.8 * u); ctx.quadraticCurveTo(0, -0.64 * u, 0.3 * u, -0.8 * u); ctx.stroke();
  // Umriss
  shape();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.5, 0.05 * u);
  ctx.strokeStyle = C.line;
  ctx.stroke();
  ctx.restore();
  // Name und Rückennummer
  const name = (p?.name ?? '').trim().toUpperCase();
  const number = p?.number ? String(p.number) : '';
  const label = number || (name[0] ?? '?');
  const showName = number && name && !/^SPIELER \d+$/.test(name);
  if (showName) {
    const short = name.length > 8 ? `${name.slice(0, 7)}.` : name;
    ctx.save();
    ctx.font = `700 ${Math.round(u * (short.length > 5 ? 0.17 : 0.2))}px ${theme.family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.ink;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(u * 0.02)}px`;
    ctx.fillText(short, 0, -0.38 * u);
    ctx.restore();
  }
  const size = u * (label.length > 1 ? 0.74 : 0.86);
  const y = showName ? 0.22 * u : 0.12 * u;
  ctx.save();
  ctx.font = `700 ${Math.round(size)}px ${theme.family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.strokeStyle = blue ? 'rgba(10,35,90,0.55)' : 'rgba(255,255,255,0.9)';
  ctx.strokeText(label, 0, y + size * 0.04);
  ctx.fillStyle = C.ink;
  ctx.fillText(label, 0, y);
  ctx.restore();
}));

export const initial = (name) => (ctx, r) => text(ctx, (name[0] ?? '?').toUpperCase(), 0, r * 0.06, r * 1.1, '#fff', 'center', 0);

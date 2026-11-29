// Gemeinsames für die Kategorie "Über Bande": Am oberen Rand des Spielfelds liegt eine Bande
// (ein Brett oder eine Turnbank auf dem Boden). Der Ball wird dagegengespielt, prallt ab und kommt
// zurück. Hier steckt, was alle Bandenspiele brauchen: wo die Bande liegt, wann der Ball an ihr
// angeschlagen hat (und wo, wie hart, von wo gespielt), wann er wieder angenommen ist, und das Zeichnen.
import { BALL_RADIUS, METERS } from '../engine.js';
import { config } from '../config.js';
import { glow, noGlow, text } from '../ui.js';

/** So nah an den oberen Rand muss der Ball kommen, damit ein Abprall als Anschlag zählt. */
export const HIT_Y = 240;
/** Hinter dieser Linie (weiter unten) beginnt ein Pass. */
export const PASS_Y = 520;
/** Wo ein abprallender Ball für die simulierten Spieler umkehrt (Mitte des Balls an der Bande). */
export const WALL_Y = 34;

/** Wie breit die Bande ist (Einstellung in der Einrichtung). */
export const BOARD_SIZES = { full: 1, two3: 2 / 3, half: 1 / 2, third: 1 / 3 };

/** Bereich der Bande auf dem Feld: { x0, x1 } (in der Mitte, Breite je nach Einstellung). */
export function boardRange(field) {
  const k = BOARD_SIZES[config.board] ?? 1;
  const w = field.w * k;
  const x0 = (field.w - w) / 2;
  return { x0: Math.max(0, x0), x1: Math.min(field.w, x0 + w), w };
}

/** Feldeinheiten pro Sekunde in km/h. */
export const kmh = (v) => v * (METERS / 1000) * 3.6;

/**
 * Erkennt Anschläge an der Bande. update() liefert bei jedem Anschlag einmal ein Ereignis:
 * { x, y, from: { x, y }, speed (km/h), t } – x = wo der Ball angeschlagen hat, from = wo der Pass begann.
 * Erkannt wird ein Anschlag daran, dass der Ball nach oben läuft, dicht an den oberen Rand kommt und
 * wieder nach unten läuft. Verschwindet der Ball kurz an der Bande (verdeckt), zählt es trotzdem.
 */
export class BankWatch {
  constructor() {
    this.prev = null;
    this.v = { x: 0, y: 0 };
    this.up = null;       // laufender Pass nach oben
    this.cool = 0;
    this.t = 0;
    this.lastHit = null;
  }

  /** Läuft gerade ein Pass zur Bande? */
  get passing() { return !!this.up; }

  update(dt, ball) {
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    if (!ball.visible) { this.prev = null; return null; }
    // eigene, beruhigte Geschwindigkeit (das Kamerabild zittert)
    if (this.prev && dt > 0) {
      const k = 0.5;
      this.v.x += ((ball.x - this.prev.x) / dt - this.v.x) * k;
      this.v.y += ((ball.y - this.prev.y) / dt - this.v.y) * k;
    }
    this.prev = { x: ball.x, y: ball.y };
    const { v } = this;
    const speed = Math.hypot(v.x, v.y);
    if (v.y < -90) {
      if (!this.up) this.up = { from: { x: ball.x - v.x * dt, y: ball.y - v.y * dt }, minY: ball.y, x: ball.x, vmax: speed };
      const u = this.up;
      if (ball.y < u.minY) { u.minY = ball.y; u.x = ball.x; }
      u.vmax = Math.max(u.vmax, speed);
      return null;
    }
    const u = this.up;
    if (!u) return null;
    if (ball.y < u.minY) { u.minY = ball.y; u.x = ball.x; }
    if (v.y > 60 && u.minY < HIT_Y && this.cool <= 0) {
      this.up = null;
      this.cool = 0.4;
      this.lastHit = { x: u.x, y: u.minY, from: u.from, speed: kmh(u.vmax), t: this.t };
      return this.lastHit;
    }
    // kam nicht bis zur Bande (oder wurde vorher gestoppt)
    if (speed < 60 && u.minY >= HIT_Y) this.up = null;
    if (ball.y > u.from.y + 120) this.up = null;
    return null;
  }
}

/**
 * Annahme: Der Ball ist in der Zone angekommen und unter Kontrolle (langsam). update() liefert true,
 * sobald er eine Viertelsekunde langsam in der Zone war.
 */
export class Receive {
  constructor() { this.reset(); }
  reset() { this.t = 0; this.prev = null; this.v = 0; }
  update(dt, ball, zone) {
    if (!ball.visible || !zone) { this.reset(); return false; }
    if (this.prev && dt > 0) this.v += (Math.hypot(ball.x - this.prev.x, ball.y - this.prev.y) / dt - this.v) * 0.5;
    this.prev = { x: ball.x, y: ball.y };
    const inside = Math.hypot(ball.x - zone.x, ball.y - zone.y) < zone.r + BALL_RADIUS * 0.5;
    this.t = inside && this.v < 320 ? this.t + dt : 0;
    return this.t >= 0.25;
  }
}

/** Zeichnet die Bande am oberen Rand: hell, wo sie liegt; seitlich daneben gedämpft. */
export function drawBoard(ctx, field, time, color = '#ffffff') {
  const { x0, x1 } = boardRange(field);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 0, field.w, 26);
  ctx.save();
  ctx.fillStyle = color;
  glow(ctx, color, 18);
  ctx.fillRect(x0, 0, x1 - x0, 10);
  noGlow(ctx);
  // Bandenstreifen
  ctx.globalAlpha = 0.35;
  for (let x = x0 + ((time * 30) % 60); x < x1; x += 60) ctx.fillRect(x, 12, 30, 6);
  ctx.restore();
}

/** Gestrichelte Passlinie: Pässe beginnen dahinter. */
export function drawPassLine(ctx, field, time, label = 'Passlinie') {
  ctx.save();
  ctx.setLineDash([18, 16]);
  ctx.lineDashOffset = -time * 20;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(60, PASS_Y);
  ctx.lineTo(field.w - 60, PASS_Y);
  ctx.stroke();
  ctx.restore();
  text(ctx, label, field.w - 70, PASS_Y + 22, 18, 'rgba(255,255,255,0.45)', 'right', 0, 500);
}

/** Zone (Kreis) mit Füllung und Rand. */
export function drawZone(ctx, z, color, time, label = '', alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha * 0.18;
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -time * 30;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.setLineDash([]);
  // Beschriftung unter dem Kreis (passt so auch bei kleinen Kreisen)
  if (label) text(ctx, label, z.x, z.y + z.r + 28, 26, color, 'center', 6, 600);
  ctx.restore();
}

/** Wohin ein Ball nach dem Abprall an der Bande läuft: Spiegelpunkt des Startpunkts. */
export const mirror = (from, hitX) => ({ x: 2 * hitX - from.x, y: from.y });

/** Symbol der Kategorie: Bande oben, Ball-Weg als V. extra(ctx, r) zeichnet Zusätzliches. */
export function bankIcon(extra) {
  return (ctx, r) => {
    ctx.strokeStyle = '#fff';
    ctx.fillStyle = '#fff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.5); ctx.lineTo(r * 0.55, -r * 0.5); ctx.stroke();
    ctx.lineWidth = r * 0.045;
    extra(ctx, r);
  };
}

/** Bot-Ziel: von hier an die Bande spielen, sodass der Ball bei `target` ankommt. */
export function bankShot(ball, target) {
  // Spiegelung an der Bande: Der Anschlagpunkt liegt dort, wo die Linie zum gespiegelten Ziel die Bande trifft.
  const ty = -target.y + 2 * WALL_Y;
  const k = (ball.y - WALL_Y) / (ball.y - ty || 1);
  const hx = ball.x + (target.x - ball.x) * k;
  return { x: hx, y: WALL_Y, roll: true, bank: { x: target.x, y: target.y } };
}

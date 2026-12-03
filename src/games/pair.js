// Gemeinsames für die Kategorie „Zu zweit“: Zwei Spieler stehen sich links und rechts neben dem Bild
// gegenüber und spielen sich den Ball quer hinüber zu (nicht von oben nach unten: dort stünde einer
// im Licht des Beamers). Sie spielen miteinander, nicht gegeneinander – die Punkte gehören beiden.
//
// Die Spiele selbst rechnen in einem gedrehten Feld, in dem „links“ oben und „rechts“ unten liegt
// (Passrichtung = y). sideways() dreht Ball, Feld und Bild passend; Schrift bleibt aufrecht, und mit
// upright() lassen sich auch Figuren aufrecht zeichnen.
// Hier steckt, was alle Spiele zu zweit brauchen: die beiden Seiten, das Erkennen eines Passes
// (los, über die Mitte, angekommen oder liegen geblieben), die Annahme und die leichtere Kinderseite.
import { BALL_RADIUS } from '../engine.js';
import { config } from '../config.js';
import { text } from '../ui.js';

/** Anteil der Feldhöhe, der zu jeder Seite gehört (dort steht man und nimmt an). */
export const SIDE = 0.27;

/** Grenzen der beiden Seiten: oben bis top, unten ab bottom; dazwischen die Mitte. */
export function sides(field) {
  const s = field.h * SIDE;
  return { top: s, bottom: field.h - s, mid: field.h / 2, s };
}

/** Auf welcher Seite liegt die Höhe y? 'links', 'rechts' oder null (Mitte). */
export function sideOf(field, y) {
  const { top, bottom } = sides(field);
  return y < top ? 'links' : y > bottom ? 'rechts' : null;
}

export const other = (side) => (side === 'links' ? 'rechts' : 'links');

/** Mitte der Seite (in Passrichtung): dorthin rollt ein Pass. */
export const homeY = (field, side) => (side === 'links' ? field.h * SIDE * 0.5 : field.h * (1 - SIDE * 0.5));

/**
 * Kinderseite: Steht ein Kind auf einer Seite, bekommt es größere Ziele und mehr Zeit.
 * config.pairKid: 'aus' | 'links' | 'rechts'. Liefert den Faktor für die Seite, von der gespielt wird.
 */
export const KID_EASE = 1.35;
export function ease(side) {
  return config.pairKid && config.pairKid !== 'aus' && config.pairKid === side ? KID_EASE : 1;
}

/** Kürzester Abstand vom Punkt p zur Strecke a–b. */
export function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
}

/**
 * Erkennt Pässe von einer Seite zur anderen. update() liefert höchstens ein Ereignis je Bild:
 *  { type: 'start', from }                         – der Ball verlässt eine Seite Richtung Mitte
 *  { type: 'cross', from, x }                      – er rollt über die Mittellinie (x = wo)
 *  { type: 'arrive', from, to, x, y, took, crossX } – er ist auf der anderen Seite angekommen
 *  { type: 'back', from }                          – er ist auf dieselbe Seite zurückgerollt
 *  { type: 'stuck', from, x, y }                   – er ist in der Mitte liegen geblieben
 * Während ein Pass läuft, steht in seg das Wegstück dieses Bildes ({ a, b }) – zum Prüfen, was er trifft.
 */
export class PassWatch {
  constructor(field) {
    this.field = field;
    this.side = null;   // Seite, auf der der Ball zuletzt lag
    this.flight = null; // laufender Pass
    this.prev = null;
    this.seg = null;
    this.v = 0;
  }

  get flying() { return !!this.flight; }

  update(dt, ball) {
    this.seg = null;
    if (!ball.visible) { this.prev = null; return null; }
    const p = { x: ball.x, y: ball.y };
    if (this.prev && dt > 0) this.v += (Math.hypot(p.x - this.prev.x, p.y - this.prev.y) / dt - this.v) * 0.4;
    const prev = this.prev ?? p;
    this.prev = p;
    const z = sideOf(this.field, p.y);
    const f = this.flight;
    if (z) {
      if (!f) { this.side = z; return null; }
      this.flight = null;
      this.side = z;
      this.seg = { a: prev, b: p };
      if (z === f.from) return { type: 'back', from: f.from };
      return { type: 'arrive', from: f.from, to: z, x: p.x, y: p.y, took: f.t, crossX: f.crossX, start: f.start };
    }
    // in der Mitte
    if (!f) {
      if (!this.side) return null; // kommt aus keiner Seite (z. B. gleich zu Beginn in der Mitte)
      this.flight = { from: this.side, t: 0, crossX: null, start: prev, slow: 0 };
      this.seg = { a: prev, b: p };
      return { type: 'start', from: this.side };
    }
    f.t += dt;
    this.seg = { a: prev, b: p };
    const mid = this.field.h / 2;
    if (f.crossX == null && (prev.y - mid) * (p.y - mid) <= 0 && prev.y !== p.y) {
      f.crossX = prev.x + ((p.x - prev.x) * (mid - prev.y)) / (p.y - prev.y);
      return { type: 'cross', from: f.from, x: f.crossX };
    }
    // liegen geblieben: eine Weile fast ohne Bewegung (oder viel zu lange unterwegs)
    f.slow = this.v < 45 ? f.slow + dt : 0;
    if (f.slow > 0.8 || f.t > 6) {
      this.flight = null;
      this.side = null;
      return { type: 'stuck', from: f.from, x: p.x, y: p.y };
    }
    return null;
  }
}

/** Annahme: Der Ball liegt ruhig (langsam) in einem Kreis. update() liefert true nach einer Viertelsekunde. */
export class Hold {
  constructor() { this.reset(); }
  reset() { this.t = 0; this.prev = null; this.v = 0; }
  update(dt, ball, zone) {
    if (!ball.visible) { this.reset(); return false; }
    if (this.prev && dt > 0) this.v += (Math.hypot(ball.x - this.prev.x, ball.y - this.prev.y) / dt - this.v) * 0.5;
    this.prev = { x: ball.x, y: ball.y };
    const inside = !zone || Math.hypot(ball.x - zone.x, ball.y - zone.y) < zone.r + BALL_RADIUS * 0.5;
    this.t = inside && this.v < 320 ? this.t + dt : 0;
    return this.t >= 0.25;
  }
}

/** Die beiden Seiten zeichnen: zarte Flächen links und rechts, gestrichelte Grenzen, Mittellinie. */
export function drawSides(ctx, field, time, active = null) {
  const { top, bottom, mid } = sides(field);
  ctx.save();
  for (const [side, y0, y1] of [['links', 0, top], ['rechts', bottom, field.h]]) {
    ctx.fillStyle = side === active ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, y0, field.w, y1 - y0);
  }
  ctx.setLineDash([16, 14]);
  ctx.lineDashOffset = -time * 18;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  for (const y of [top, bottom]) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(field.w - 40, y); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.moveTo(40, mid); ctx.lineTo(field.w - 40, mid); ctx.stroke();
  // Kinderseite: kleines Schild „leichter“
  if (config.pairKid && config.pairKid !== 'aus') {
    const left = config.pairKid === 'links';
    text(ctx, 'Kinderseite: größere Ziele, mehr Zeit', 40, left ? top - 18 : bottom + 18, 20, 'rgba(255,255,255,0.7)', left ? 'right' : 'left', 0, 500);
  }
  ctx.restore();
}

/** Pfeil, der zeigt, wer gerade spielen darf: von der Seite des Balls über die Mitte. */
export function drawTurn(ctx, field, side, time, x = field.w / 2) {
  if (!side) return;
  const { mid } = sides(field);
  const dir = side === 'rechts' ? -1 : 1;
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 4);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i++) {
    const y = mid - dir * 40 + dir * i * 34;
    ctx.beginPath();
    ctx.moveTo(x - 22, y);
    ctx.lineTo(x + 22, y);
    ctx.lineTo(x, y + dir * 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Punkt d über (x, y) – so, wie man aufs Bild schaut (im gedrehten Feld ist „oben“ die x-Richtung). */
export const above = (env, x, y, d) => (env.rotated ? { x: x + d, y } : { x, y: y - d });

/**
 * Zeichnet fn() um den Punkt (x, y) aufrecht – auch wenn das Spielfeld gedreht ist (Figuren, Bilder).
 * fn zeichnet um den Ursprung.
 */
export function upright(ctx, env, x, y, fn) {
  ctx.save();
  ctx.translate(x, y);
  if (env.rotated) ctx.rotate(Math.PI / 2);
  fn();
  ctx.restore();
}

/**
 * Macht aus einer Spielklasse ein Spiel, bei dem quer über das Bild (links ↔ rechts) gespielt wird.
 * Die Klasse rechnet in einem gedrehten Feld (Breite = Bildhöhe, Höhe = Bildbreite, „links“ oben);
 * Ball und Bild werden umgerechnet. Für die simulierten Spieler gibt es toVirtual/toScreen.
 */
export function sideways(Game) {
  return (env) => new Sideways(env, Game);
}

class Sideways {
  constructor(env, Game) {
    this.env = env;
    this.vfield = { w: env.field.h, h: env.field.w };
    const self = this;
    const inner = Object.create(env, { field: { get: () => self.vfield }, rotated: { value: true } });
    this.inner = new Game(inner);
  }

  sync() {
    this.vfield.w = this.env.field.h;
    this.vfield.h = this.env.field.w;
  }

  /** Bild → gedrehtes Feld: links wird oben. */
  toVirtual(b) {
    return { ...b, x: this.env.field.h - b.y, y: b.x, vx: -(b.vy || 0), vy: b.vx || 0 };
  }

  /** Gedrehtes Feld → Bild. */
  toScreen(p) {
    return p && { ...p, x: p.y, y: this.env.field.h - p.x };
  }

  update(dt, ball) {
    this.sync();
    this.inner.update(dt, this.toVirtual(ball));
  }

  draw(ctx) {
    this.sync();
    ctx.save();
    ctx.translate(0, this.env.field.h);
    ctx.rotate(-Math.PI / 2);
    // Schrift aufrecht: jede Zeile um ihren Ankerpunkt zurückdrehen
    const fill = ctx.fillText;
    ctx.fillText = function (str, x, y, ...rest) {
      this.save();
      this.translate(x, y);
      this.rotate(Math.PI / 2);
      fill.call(this, str, 0, 0, ...rest);
      this.restore();
    };
    try {
      this.inner.draw(ctx);
    } finally {
      delete ctx.fillText;
      ctx.restore();
    }
  }
}

/** Symbol der Kategorie: zwei Spieler links und rechts, dazwischen der Pass. extra(ctx, r) zeichnet Zusätzliches. */
export function pairIcon(extra) {
  return (ctx, r) => {
    ctx.rotate(-Math.PI / 2); // gezeichnet wie im gedrehten Feld: Seiten oben/unten → links/rechts
    ctx.strokeStyle = '#fff';
    ctx.fillStyle = '#fff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * 0.06;
    for (const y of [-0.62, 0.62]) { ctx.beginPath(); ctx.moveTo(-r * 0.45, r * y); ctx.lineTo(r * 0.45, r * y); ctx.stroke(); }
    ctx.lineWidth = r * 0.045;
    extra(ctx, r);
  };
}

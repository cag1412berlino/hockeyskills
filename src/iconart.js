// Gezeichnete Symbole für die Schwerpunkte, das Menü und die Stufen – mit Ball, Schläger und
// zwei Tönen (Weiß und zartes Weiß), damit sie nicht nur aus dünnen Linien bestehen.
// Alles ist in Weiß gemalt: Auf weißen Aufnähern färbt withInk es automatisch vereinsblau.
// r = Radius des Aufnähers, gezeichnet um den Nullpunkt.
import { star } from './draw.js';

const W = '#ffffff';
const SOFT = 'rgba(255,255,255,0.3)';
const HALF = 'rgba(255,255,255,0.6)';

const line = (ctx, r, w = 0.065, color = W) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = r * w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
};
const dot = (ctx, x, y, s, color = W) => { ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); };

/** Hockeyball mit Dellen. */
export function ball(ctx, x, y, s) {
  dot(ctx, x, y, s);
  ctx.fillStyle = 'rgba(12,40,110,0.28)';
  for (const [dx, dy] of [[-0.35, -0.3], [0.3, -0.38], [0.38, 0.22], [-0.22, 0.36], [0.02, 0.02]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.14, 0, Math.PI * 2); ctx.fill();
  }
}

/** Hockeyschläger: Schaft von (x0, y0) nach unten, unten der gebogene Kopf nach links (dir = -1) oder rechts. */
export function stick(ctx, r, x0, y0, x1, y1, dir = -1) {
  line(ctx, r, 0.085);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.quadraticCurveTo(x1 + dir * r * 0.02, y1 + r * 0.16, x1 + dir * r * 0.16, y1 + r * 0.12);
  ctx.stroke();
  // Griffband oben
  line(ctx, r, 0.12, HALF);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + (x1 - x0) * 0.18, y0 + (y1 - y0) * 0.18);
  ctx.stroke();
}

/** Pfeilspitze am Ende eines Strichs (Richtung a). */
function head(ctx, r, x, y, a, s = 0.13) {
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * r * s, y + Math.sin(a) * r * s);
  ctx.lineTo(x + Math.cos(a + 2.4) * r * s, y + Math.sin(a + 2.4) * r * s);
  ctx.lineTo(x + Math.cos(a - 2.4) * r * s, y + Math.sin(a - 2.4) * r * s);
  ctx.closePath();
  ctx.fillStyle = W;
  ctx.fill();
}

/** Kleiner Funkelstern mit vier Zacken. */
function sparkle(ctx, x, y, s, color = W) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const k = i % 2 ? 0.28 : 1;
    ctx.lineTo(x + Math.cos(a) * s * k, y + Math.sin(a) * s * k);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Treffen: Zielscheibe, der Ball fliegt mit Schwung hinein. */
export function target(ctx, r) {
  dot(ctx, -r * 0.06, r * 0.06, r * 0.52, SOFT);
  line(ctx, r, 0.06);
  for (const k of [0.52, 0.32]) { ctx.beginPath(); ctx.arc(-r * 0.06, r * 0.06, r * k, 0, Math.PI * 2); ctx.stroke(); }
  dot(ctx, -r * 0.06, r * 0.06, r * 0.13);
  // Flugbahn mit Tempostrichen
  line(ctx, r, 0.045, HALF);
  for (const [o, len] of [[-0.09, 0.2], [0, 0.28], [0.09, 0.2]]) {
    ctx.beginPath();
    ctx.moveTo(r * (0.44 + o + len * 0.7), r * (-0.48 + o - len * 0.7));
    ctx.lineTo(r * (0.44 + o + 0.1), r * (-0.48 + o - 0.1));
    ctx.stroke();
  }
  ball(ctx, r * 0.3, -r * 0.34, r * 0.13);
}

/** Führen: der Ball am Schläger auf einer geschwungenen Spur. */
export function dribble(ctx, r) {
  line(ctx, r, 0.05, HALF);
  ctx.setLineDash([r * 0.02, r * 0.11]);
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, r * 0.42);
  ctx.bezierCurveTo(-r * 0.25, -r * 0.2, -r * 0.05, r * 0.55, r * 0.14, r * 0.12);
  ctx.stroke();
  ctx.setLineDash([]);
  stick(ctx, r, r * 0.55, -r * 0.58, r * 0.42, r * 0.06, -1);
  ball(ctx, r * 0.18, r * 0.08, r * 0.14);
}

/** Wechsel: zwei Hütchen, der Ball pendelt hin und her. */
export function switchSides(ctx, r) {
  for (const s of [-1, 1]) cone(ctx, r, s * r * 0.46, r * 0.3, 1.2);
  // Bogen mit zwei Spitzen über dem Ball
  line(ctx, r, 0.06);
  ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.3, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  head(ctx, r, Math.cos(Math.PI * 1.15) * r * 0.3, r * 0.12 + Math.sin(Math.PI * 1.15) * r * 0.3, Math.PI * 1.15 - Math.PI / 2 - 0.2 + Math.PI);
  head(ctx, r, Math.cos(Math.PI * 1.85) * r * 0.3, r * 0.12 + Math.sin(Math.PI * 1.85) * r * 0.3, Math.PI * 1.85 + Math.PI / 2 + 0.2);
  ball(ctx, 0, r * 0.18, r * 0.14);
}

/** Stoppen: Stoppschild, darin ein Ball, der gerade zum Liegen kommt. */
export function stopBall(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    ctx.lineTo(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54);
  }
  ctx.closePath();
  ctx.fillStyle = SOFT; ctx.fill();
  line(ctx, r, 0.07); ctx.stroke();
  // Spur aus Punkten: Der Ball ist von links gekommen und liegt jetzt still
  for (const [x, k] of [[-0.4, 0.035], [-0.28, 0.048], [-0.15, 0.06]]) dot(ctx, x * r, 0, k * r, HALF);
  ball(ctx, r * 0.1, 0, r * 0.17);
}

/** Tricks: Schwung um den Ball herum, mit Funkeln. */
export function trick(ctx, r) {
  line(ctx, r, 0.065);
  ctx.beginPath(); ctx.arc(0, r * 0.08, r * 0.36, Math.PI * 0.85, Math.PI * 2.1); ctx.stroke();
  const a = Math.PI * 2.1;
  head(ctx, r, Math.cos(a) * r * 0.36, r * 0.08 + Math.sin(a) * r * 0.36, a + Math.PI / 2, 0.15);
  line(ctx, r, 0.05, HALF);
  ctx.setLineDash([r * 0.02, r * 0.1]);
  ctx.beginPath(); ctx.arc(0, r * 0.08, r * 0.36, Math.PI * 0.2, Math.PI * 0.75); ctx.stroke();
  ctx.setLineDash([]);
  ball(ctx, 0, r * 0.08, r * 0.15);
  sparkle(ctx, -r * 0.42, -r * 0.42, r * 0.13);
  sparkle(ctx, r * 0.48, -r * 0.5, r * 0.08, HALF);
  sparkle(ctx, r * 0.5, r * 0.45, r * 0.07, HALF);
}

/** Über Bande: Brett oben, der Ball prallt ab und rollt ins Tor. */
export function board(ctx, r) {
  ctx.beginPath(); ctx.roundRect(-r * 0.62, -r * 0.62, r * 1.24, r * 0.16, r * 0.04);
  ctx.fillStyle = SOFT; ctx.fill();
  line(ctx, r, 0.05); ctx.stroke();
  line(ctx, r, 0.03, HALF);
  for (const x of [-0.3, 0, 0.3]) { ctx.beginPath(); ctx.moveTo(r * x, -r * 0.6); ctx.lineTo(r * x, -r * 0.48); ctx.stroke(); }
  // Weg des Balls
  line(ctx, r, 0.05, HALF);
  ctx.setLineDash([r * 0.02, r * 0.1]);
  ctx.beginPath(); ctx.moveTo(-r * 0.36, r * 0.36); ctx.lineTo(-r * 0.02, -r * 0.42); ctx.lineTo(r * 0.28, r * 0.12); ctx.stroke();
  ctx.setLineDash([]);
  sparkle(ctx, -r * 0.02, -r * 0.4, r * 0.12);
  // Tor
  ctx.beginPath(); ctx.rect(r * 0.18, r * 0.16, r * 0.38, r * 0.24);
  ctx.fillStyle = SOFT; ctx.fill();
  line(ctx, r, 0.03, HALF);
  for (const x of [0.3, 0.43]) { ctx.beginPath(); ctx.moveTo(r * x, r * 0.16); ctx.lineTo(r * x, r * 0.4); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(r * 0.18, r * 0.28); ctx.lineTo(r * 0.56, r * 0.28); ctx.stroke();
  line(ctx, r, 0.06);
  ctx.beginPath(); ctx.moveTo(r * 0.18, r * 0.4); ctx.lineTo(r * 0.18, r * 0.16); ctx.lineTo(r * 0.56, r * 0.16); ctx.lineTo(r * 0.56, r * 0.4); ctx.stroke();
  ball(ctx, -r * 0.38, r * 0.4, r * 0.13);
}

/** Karriere: geschwungener Weg mit Stationen, oben die Zielfahne. */
export function career(ctx, r) {
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.48);
    ctx.bezierCurveTo(r * 0.4, r * 0.42, -r * 0.5, -r * 0.02, r * 0.12, -r * 0.12);
  };
  path(); line(ctx, r, 0.2, SOFT); ctx.stroke();
  path(); line(ctx, r, 0.035, W); ctx.setLineDash([r * 0.06, r * 0.07]); ctx.stroke(); ctx.setLineDash([]);
  for (const [x, y, s] of [[-0.5, 0.48, 0.08], [0.02, 0.26, 0.08]]) dot(ctx, x * r, y * r, s * r);
  // Fahne mit Karomuster
  line(ctx, r, 0.06);
  ctx.beginPath(); ctx.moveTo(r * 0.12, -r * 0.12); ctx.lineTo(r * 0.12, -r * 0.6); ctx.stroke();
  const fx = r * 0.15, fy = -r * 0.6, cw = r * 0.11, ch = r * 0.1;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? SOFT : W;
    ctx.fillRect(fx + i * cw, fy + j * ch, cw, ch);
  }
  line(ctx, r, 0.025); ctx.strokeRect(fx, fy, cw * 3, ch * 2);
  sparkle(ctx, r * 0.5, -r * 0.1, r * 0.08, HALF);
}

/** Training: Stoppuhr, die schon ein Stück gelaufen ist. */
export function stopwatch(ctx, r) {
  const cy = r * 0.08, R = r * 0.4;
  dot(ctx, 0, cy, R, SOFT);
  // gelaufene Zeit
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.arc(0, cy, R, -Math.PI / 2, Math.PI * 0.15); ctx.closePath();
  ctx.fillStyle = HALF; ctx.fill();
  line(ctx, r, 0.07); ctx.beginPath(); ctx.arc(0, cy, R, 0, Math.PI * 2); ctx.stroke();
  line(ctx, r, 0.035);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, k = i % 3 ? 0.86 : 0.74;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * k, cy + Math.sin(a) * R * k); ctx.lineTo(Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94); ctx.stroke();
  }
  // Zeiger, Krone und Seitenknopf
  line(ctx, r, 0.06); ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(Math.cos(Math.PI * 0.15) * R * 0.78, cy + Math.sin(Math.PI * 0.15) * R * 0.78); ctx.stroke();
  dot(ctx, 0, cy, r * 0.06);
  ctx.fillStyle = W;
  ctx.beginPath(); ctx.roundRect(-r * 0.12, -r * 0.5, r * 0.24, r * 0.1, r * 0.03); ctx.fill();
  ctx.fillRect(-r * 0.04, -r * 0.42, r * 0.08, r * 0.1);
  ctx.save(); ctx.translate(0, cy); ctx.rotate(Math.PI / 4);
  ctx.beginPath(); ctx.roundRect(-r * 0.05, -R - r * 0.12, r * 0.1, r * 0.1, r * 0.02); ctx.fill();
  ctx.restore();
}

/** Duell: zwei Trikots, dazwischen ein Blitz. */
export function duel(ctx, r) {
  const shirt = (cx, fill) => {
    const u = r * 0.24;
    ctx.beginPath();
    ctx.moveTo(cx - 0.3 * u, -0.82 * u); ctx.quadraticCurveTo(cx, -0.6 * u, cx + 0.3 * u, -0.82 * u);
    for (const [x, y] of [[0.8, -0.62], [1.12, -0.1], [0.7, 0.04], [0.68, 0.9], [-0.68, 0.9], [-0.7, 0.04], [-1.12, -0.1], [-0.8, -0.62]]) ctx.lineTo(cx + x * u, y * u);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    line(ctx, r, 0.045); ctx.stroke();
  };
  ctx.save(); ctx.translate(0, r * 0.04);
  shirt(-r * 0.32, W);
  shirt(r * 0.32, SOFT);
  ctx.restore();
  // Blitz
  ctx.beginPath();
  ctx.moveTo(r * 0.04, -r * 0.5); ctx.lineTo(-r * 0.1, r * 0.04); ctx.lineTo(r * 0.02, r * 0.04);
  ctx.lineTo(-r * 0.06, r * 0.52); ctx.lineTo(r * 0.12, -r * 0.06); ctx.lineTo(0, -r * 0.06); ctx.closePath();
  ctx.fillStyle = W; ctx.fill();
}

/** Heute: Sonnenstrahlen um das Symbol der Übung des Tages. */
export const sunny = (icon) => (ctx, r) => {
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8, long = i % 2 === 0;
    const r0 = r * 0.68, r1 = r * (long ? 0.86 : 0.78), wdt = long ? 0.08 : 0.06;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - wdt) * r0, Math.sin(a - wdt) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a + wdt) * r0, Math.sin(a + wdt) * r0);
    ctx.closePath();
    ctx.fillStyle = long ? W : HALF;
    ctx.fill();
  }
  ctx.save();
  ctx.scale(0.76, 0.76);
  icon(ctx, r);
  ctx.restore();
};

/** Schwierigkeit: ein Berg, je Stufe höher – oben das Fähnchen, unten so viele volle Sterne wie die Stufe. */
export const levelStars = (n) => (ctx, r) => {
  const base = r * 0.24;
  const peak = [-0.06, -0.3, -0.5][n - 1] * r;
  const wide = r * [0.5, 0.52, 0.58][n - 1];
  const tip = r * 0.045;
  const px = n === 3 ? r * 0.04 : 0;
  // kleine Nachbarberge (zart)
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  if (n >= 2) { ctx.beginPath(); ctx.moveTo(-r * 0.62, base); ctx.lineTo(-r * 0.38, base - r * 0.36); ctx.lineTo(-r * 0.1, base); ctx.fill(); }
  if (n >= 3) { ctx.beginPath(); ctx.moveTo(r * 0.1, base); ctx.lineTo(r * 0.42, base - r * 0.46); ctx.lineTo(r * 0.64, base); ctx.fill(); }
  // Hauptberg
  ctx.beginPath(); ctx.moveTo(px - wide, base);
  if (n === 1) ctx.quadraticCurveTo(px, peak - r * 0.3, px + wide, base);
  else { ctx.lineTo(px - tip, peak + tip * 0.6); ctx.quadraticCurveTo(px, peak - tip * 0.4, px + tip, peak + tip * 0.6); ctx.lineTo(px + wide, base); }
  ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fill();
  line(ctx, r, 0.05); ctx.stroke();
  const top = n === 1 ? (peak - r * 0.3 + base) / 2 + r * 0.0 : peak;
  // Schneekappe für die hohen Berge
  if (n >= 2) {
    const d = r * (n === 3 ? 0.32 : 0.24), k = (wide / (base - peak)) * d;
    ctx.beginPath(); ctx.moveTo(px - k, peak + d);
    ctx.lineTo(px - k * 0.4, peak + d * 0.78); ctx.lineTo(px, peak + d); ctx.lineTo(px + k * 0.45, peak + d * 0.74); ctx.lineTo(px + k, peak + d);
    ctx.lineTo(px + tip, peak + tip * 0.6); ctx.quadraticCurveTo(px, peak - tip * 0.4, px - tip, peak + tip * 0.6);
    ctx.closePath(); ctx.fillStyle = W; ctx.fill();
  }
  // Fähnchen auf dem Gipfel
  const fy = n === 1 ? top - r * 0.01 : peak;
  line(ctx, r, 0.04); ctx.beginPath(); ctx.moveTo(px, fy); ctx.lineTo(px, fy - r * 0.24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px, fy - r * 0.24); ctx.quadraticCurveTo(px + r * 0.1, fy - r * 0.25, px + r * 0.17, fy - r * 0.19);
  ctx.quadraticCurveTo(px + r * 0.1, fy - r * 0.14, px, fy - r * 0.14); ctx.closePath(); ctx.fillStyle = W; ctx.fill();
  // Boden und Sterne
  line(ctx, r, 0.05); ctx.beginPath(); ctx.moveTo(-r * 0.6, base); ctx.lineTo(r * 0.6, base); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * r * 0.3, y = r * 0.46;
    star(ctx, x, y, r * 0.13, i < n ? W : SOFT);
  }
};

/** Tempo: Tacho mit drei Feldern, der Zeiger steht auf langsam, normal oder schnell. */
export const speedArrows = (n) => (ctx, r) => {
  const cy = r * 0.16, R = r * 0.5;
  for (let i = 0; i < 3; i++) {
    const a0 = Math.PI + (i * Math.PI) / 3 + 0.06, a1 = Math.PI + ((i + 1) * Math.PI) / 3 - 0.06;
    line(ctx, r, 0.12, i < n ? W : SOFT); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(0, cy, R, a0, a1); ctx.stroke();
  }
  ctx.lineCap = 'round';
  const a = Math.PI + ((n - 0.5) * Math.PI) / 3;
  line(ctx, r, 0.07);
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72); ctx.stroke();
  dot(ctx, 0, cy, r * 0.09);
  dot(ctx, 0, cy, r * 0.035, 'rgba(12,40,110,0.45)');
  // Fahrtwind unter dem Tacho, je schneller desto mehr
  line(ctx, r, 0.045, HALF);
  for (let i = 0; i < n; i++) { const y = cy + r * (0.16 + i * 0.1), l = r * (0.16 + i * 0.07); ctx.beginPath(); ctx.moveTo(-l, y); ctx.lineTo(l, y); ctx.stroke(); }
};

/** Freies Spiel: Unendlich-Schleife, auf der ein Ball endlos kreist. */
export function endless(ctx, r) {
  const loop = () => {
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.2, -r * 0.34, r * 0.6, -r * 0.3, r * 0.6, 0);
    ctx.bezierCurveTo(r * 0.6, r * 0.3, r * 0.2, r * 0.34, 0, 0);
    ctx.bezierCurveTo(-r * 0.2, -r * 0.34, -r * 0.6, -r * 0.3, -r * 0.6, 0);
    ctx.bezierCurveTo(-r * 0.6, r * 0.3, -r * 0.2, r * 0.34, 0, 0);
  };
  ctx.beginPath(); loop(); line(ctx, r, 0.16, SOFT); ctx.stroke();
  line(ctx, r, 0.07); ctx.beginPath(); loop(); ctx.stroke();
  ball(ctx, r * 0.46, -r * 0.18, r * 0.14);
}

// ---------------------------------------------------------------------------------------------
// Symbole der einzelnen Übungen (die ersten Übungen der Schwerpunkte stehen oben).

const P = Math.PI;
/** Gestrichelter Weg (halb weiß). */
function dashed(ctx, r, draw, w = 0.05) {
  line(ctx, r, w, HALF);
  ctx.setLineDash([r * 0.02, r * 0.1]);
  ctx.beginPath(); draw(); ctx.stroke();
  ctx.setLineDash([]);
}
/** Hütchen mit Streifen, Spitze nach oben, Fuß bei (x, y). */
function cone(ctx, r, x, y, s = 1) {
  const k = r * s;
  ctx.beginPath(); ctx.moveTo(x - k * 0.13, y); ctx.lineTo(x - k * 0.035, y - k * 0.34); ctx.quadraticCurveTo(x, y - k * 0.37, x + k * 0.035, y - k * 0.34); ctx.lineTo(x + k * 0.13, y); ctx.closePath();
  ctx.fillStyle = W; ctx.fill();
  ctx.fillStyle = 'rgba(12,40,110,0.35)';
  ctx.beginPath(); ctx.moveTo(x - k * 0.095, y - k * 0.1); ctx.lineTo(x - k * 0.065, y - k * 0.19); ctx.lineTo(x + k * 0.065, y - k * 0.19); ctx.lineTo(x + k * 0.095, y - k * 0.1); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(x - k * 0.2, y - k * 0.02, k * 0.4, k * 0.06, k * 0.03); ctx.fillStyle = W; ctx.fill();
}
/** Leuchtkugel: Ring mit Kern. */
function orb(ctx, r, x, y, s) {
  dot(ctx, x, y, s, SOFT);
  line(ctx, r, 0.045); ctx.beginPath(); ctx.arc(x, y, s, 0, P * 2); ctx.stroke();
  dot(ctx, x, y, s * 0.42);
}
/** Bande oben im Bild, wie bei „Über Bande“. */
function wall(ctx, r) {
  ctx.beginPath(); ctx.roundRect(-r * 0.62, -r * 0.62, r * 1.24, r * 0.14, r * 0.04);
  ctx.fillStyle = SOFT; ctx.fill();
  line(ctx, r, 0.045); ctx.stroke();
}
/** Pfeil von a nach b (gerade). */
function arrow(ctx, r, x0, y0, x1, y1, w = 0.06) {
  line(ctx, r, w);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  head(ctx, r, x1, y1, Math.atan2(y1 - y0, x1 - x0), 0.12);
}
/** Stachelball. */
function spiky(ctx, r, x, y, s) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * P) / 8, k = i % 2 ? 0.72 : 1.18;
    ctx.lineTo(x + Math.cos(a) * s * k, y + Math.sin(a) * s * k);
  }
  ctx.closePath();
  ctx.fillStyle = SOFT; ctx.fill();
  line(ctx, r, 0.04); ctx.stroke();
}

export const gameArt = {
  // ---- Treffen
  cloud(ctx, r) {
    for (const [x, y, s] of [[-0.3, -0.22, 0.2], [-0.08, -0.32, 0.24], [0.16, -0.22, 0.19], [-0.08, -0.12, 0.2]]) dot(ctx, x * r, y * r, s * r, HALF);
    line(ctx, r, 0.04, SOFT);
    for (const x of [-0.26, -0.06, 0.14]) { ctx.beginPath(); ctx.moveTo(x * r, r * 0.06); ctx.lineTo((x - 0.05) * r, r * 0.18); ctx.stroke(); }
    orb(ctx, r, r * 0.34, r * 0.3, r * 0.15);
    ball(ctx, -r * 0.34, r * 0.38, r * 0.13);
  },
  dodge(ctx, r) {
    spiky(ctx, r, -r * 0.26, -r * 0.2, r * 0.2);
    star(ctx, r * 0.36, -r * 0.3, r * 0.15, W);
    line(ctx, r, 0.06);
    ctx.beginPath(); ctx.moveTo(-r * 0.2, r * 0.42); ctx.quadraticCurveTo(r * 0.3, r * 0.4, r * 0.32, -r * 0.08); ctx.stroke();
    head(ctx, r, r * 0.32, -r * 0.08, -P / 2 - 0.1, 0.12);
    ball(ctx, -r * 0.3, r * 0.42, r * 0.13);
  },
  chase(ctx, r) {
    // Verfolger mit Augen, vorne der Ball mit Tempostrichen
    dot(ctx, -r * 0.3, r * 0.08, r * 0.24, SOFT);
    line(ctx, r, 0.045); ctx.beginPath(); ctx.arc(-r * 0.3, r * 0.08, r * 0.24, 0, P * 2); ctx.stroke();
    for (const x of [-0.36, -0.2]) { dot(ctx, x * r, 0, r * 0.06); dot(ctx, (x + 0.02) * r, 0, r * 0.025, 'rgba(12,40,110,0.6)'); }
    line(ctx, r, 0.045, HALF);
    for (const y of [-0.08, 0.04, 0.16]) { ctx.beginPath(); ctx.moveTo(r * 0.04, r * y); ctx.lineTo(r * 0.18, r * y); ctx.stroke(); }
    ball(ctx, r * 0.36, r * 0.04, r * 0.15);
  },
  bricks(ctx, r) {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
      if (row === 2 && i === 1) continue; // ein Klotz ist schon weg
      ctx.fillStyle = (row + i) % 2 ? W : HALF;
      ctx.beginPath(); ctx.roundRect((-0.5 + i * 0.25) * r, (-0.52 + row * 0.15) * r, r * 0.22, r * 0.12, r * 0.02); ctx.fill();
    }
    dashed(ctx, r, () => { ctx.moveTo(r * 0.06, r * 0.32); ctx.lineTo(-r * 0.2, -r * 0.1); });
    dot(ctx, r * 0.08, r * 0.28, r * 0.08);
    ctx.beginPath(); ctx.roundRect(-r * 0.3, r * 0.4, r * 0.6, r * 0.1, r * 0.05); ctx.fillStyle = W; ctx.fill();
  },
  // ---- Führen
  slalom(ctx, r) {
    // drei Stangen mit Fähnchen, der Ball schlängelt sich durch
    line(ctx, r, 0.075, HALF);
    ctx.beginPath(); ctx.moveTo(-r * 0.56, r * 0.3);
    ctx.bezierCurveTo(-r * 0.4, -r * 0.3, -r * 0.2, -r * 0.3, -r * 0.1, r * 0.06);
    ctx.bezierCurveTo(r * 0.0, r * 0.42, r * 0.2, r * 0.42, r * 0.3, r * 0.06);
    ctx.bezierCurveTo(r * 0.36, -r * 0.16, r * 0.46, -r * 0.24, r * 0.56, -r * 0.2);
    ctx.stroke();
    for (const [x, y, d] of [[-0.3, 0.38, 1], [0.1, -0.02, -1], [0.44, 0.38, 1]]) {
      line(ctx, r, 0.06); ctx.beginPath(); ctx.moveTo(x * r, y * r); ctx.lineTo(x * r, (y - 0.44) * r); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x * r, (y - 0.44) * r); ctx.lineTo((x + 0.18 * d) * r, (y - 0.37) * r); ctx.lineTo(x * r, (y - 0.3) * r); ctx.closePath();
      ctx.fillStyle = W; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x * r, y * r, r * 0.08, r * 0.03, 0, 0, P * 2); ctx.fillStyle = HALF; ctx.fill();
    }
    ball(ctx, -r * 0.5, r * 0.16, r * 0.12);
  },
  run(ctx, r) {
    // Bahn in die Tiefe, ein Hindernis, vorne der Ball
    ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.55); ctx.lineTo(r * 0.12, -r * 0.55); ctx.lineTo(r * 0.5, r * 0.52); ctx.lineTo(-r * 0.5, r * 0.52); ctx.closePath();
    ctx.fillStyle = SOFT; ctx.fill();
    line(ctx, r, 0.05); ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.55); ctx.lineTo(-r * 0.5, r * 0.52); ctx.moveTo(r * 0.12, -r * 0.55); ctx.lineTo(r * 0.5, r * 0.52); ctx.stroke();
    dashed(ctx, r, () => { ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 0.5); }, 0.04);
    cone(ctx, r, r * 0.1, -r * 0.08, 0.7);
    ball(ctx, -r * 0.12, r * 0.32, r * 0.14);
  },
  wire(ctx, r) {
    const wave = (o) => { ctx.moveTo(-r * 0.6, o * r); ctx.bezierCurveTo(-r * 0.25, (o - 0.5) * r, r * 0.2, (o + 0.5) * r, r * 0.6, o * r); };
    ctx.beginPath(); wave(-0.16); ctx.lineTo(r * 0.6, r * 0.16);
    ctx.bezierCurveTo(r * 0.2, r * 0.66, -r * 0.25, -r * 0.34, -r * 0.6, r * 0.16); ctx.closePath();
    ctx.fillStyle = SOFT; ctx.fill();
    line(ctx, r, 0.055); ctx.beginPath(); wave(-0.16); ctx.stroke(); ctx.beginPath(); wave(0.16); ctx.stroke();
    ball(ctx, -r * 0.06, -r * 0.01, r * 0.11);
    sparkle(ctx, r * 0.42, -r * 0.42, r * 0.08, HALF);
  },
  eight(ctx, r) {
    cone(ctx, r, -r * 0.26, r * 0.12, 0.75);
    cone(ctx, r, r * 0.26, r * 0.12, 0.75);
    dashed(ctx, r, () => {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(r * 0.2, -r * 0.4, r * 0.62, -r * 0.3, r * 0.56, r * 0.06);
      ctx.bezierCurveTo(r * 0.5, r * 0.42, r * 0.16, r * 0.3, 0, 0);
      ctx.bezierCurveTo(-r * 0.16, -r * 0.3, -r * 0.5, -r * 0.42, -r * 0.56, -r * 0.06);
      ctx.bezierCurveTo(-r * 0.62, r * 0.3, -r * 0.2, r * 0.4, 0, 0);
    });
    ball(ctx, r * 0.5, -r * 0.22, r * 0.12);
  },
  spotlight(ctx, r) {
    ctx.beginPath(); ctx.moveTo(-r * 0.08, -r * 0.6); ctx.lineTo(r * 0.08, -r * 0.6); ctx.lineTo(r * 0.42, r * 0.28); ctx.lineTo(-r * 0.42, r * 0.28); ctx.closePath();
    ctx.fillStyle = SOFT; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, r * 0.3, r * 0.44, r * 0.16, 0, 0, P * 2); ctx.fillStyle = HALF; ctx.fill();
    ctx.fillStyle = W; ctx.beginPath(); ctx.roundRect(-r * 0.12, -r * 0.66, r * 0.24, r * 0.1, r * 0.03); ctx.fill();
    ball(ctx, r * 0.04, r * 0.26, r * 0.13);
  },
  trace(ctx, r) {
    // Herz zum Nachfahren: halb schon gefahren (durchgezogen), halb gestrichelt
    const heart = () => {
      ctx.moveTo(0, r * 0.42);
      ctx.bezierCurveTo(-r * 0.62, r * 0.02, -r * 0.38, -r * 0.56, 0, -r * 0.2);
      ctx.bezierCurveTo(r * 0.38, -r * 0.56, r * 0.62, r * 0.02, 0, r * 0.42);
    };
    ctx.beginPath(); heart(); ctx.fillStyle = SOFT; ctx.fill();
    dashed(ctx, r, heart, 0.05);
    line(ctx, r, 0.07);
    ctx.beginPath(); ctx.moveTo(0, r * 0.42); ctx.bezierCurveTo(-r * 0.62, r * 0.02, -r * 0.38, -r * 0.56, 0, -r * 0.2); ctx.stroke();
    ball(ctx, 0, -r * 0.2, r * 0.12);
  },
  // ---- Wechsel
  taps(ctx, r) {
    line(ctx, r, 0.06); ctx.beginPath(); ctx.moveTo(0, -r * 0.52); ctx.lineTo(0, r * 0.52); ctx.stroke();
    line(ctx, r, 0.06);
    ctx.beginPath(); ctx.moveTo(-r * 0.42, -r * 0.24); ctx.lineTo(r * 0.42, -r * 0.24); ctx.stroke();
    head(ctx, r, r * 0.46, -r * 0.24, 0); head(ctx, r, -r * 0.46, -r * 0.24, P);
    dashed(ctx, r, () => { ctx.moveTo(-r * 0.2, r * 0.24); ctx.lineTo(r * 0.2, r * 0.24); });
    ball(ctx, -r * 0.3, r * 0.24, r * 0.13);
    ball(ctx, r * 0.3, r * 0.24, r * 0.13);
  },
  rhythm(ctx, r) {
    // Kreis, in den der Ball soll – die Kugel kommt im Takt auf einem Bogen angeflogen
    dot(ctx, -r * 0.14, r * 0.22, r * 0.26, SOFT);
    line(ctx, r, 0.055); ctx.beginPath(); ctx.arc(-r * 0.14, r * 0.22, r * 0.26, 0, P * 2); ctx.stroke();
    for (const [x, y, s] of [[0.46, -0.34, 0.04], [0.34, -0.12, 0.055], [0.18, 0.04, 0.07]]) dot(ctx, x * r, y * r, s * r, HALF);
    ball(ctx, -r * 0.14, r * 0.22, r * 0.12);
    // Note
    line(ctx, r, 0.05); ctx.beginPath(); ctx.moveTo(-r * 0.26, -r * 0.24); ctx.lineTo(-r * 0.26, -r * 0.56); ctx.lineTo(-r * 0.08, -r * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.24, r * 0.08, r * 0.06, -0.4, 0, P * 2); ctx.fillStyle = W; ctx.fill();
  },
  rain(ctx, r) {
    for (const [x, y, s] of [[-0.32, -0.36, 0.13], [0.12, -0.46, 0.1], [0.36, -0.14, 0.12]]) {
      line(ctx, r, 0.04, HALF);
      ctx.beginPath(); ctx.moveTo(x * r, (y - s - 0.16) * r); ctx.lineTo(x * r, (y - s - 0.04) * r); ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 7; i++) { const a = (i * P * 2) / 7, k = 0.8 + ((i * 37) % 5) * 0.06; ctx.lineTo(x * r + Math.cos(a) * s * r * k, y * r + Math.sin(a) * s * r * k); }
      ctx.closePath(); ctx.fillStyle = W; ctx.fill();
    }
    ctx.beginPath(); ctx.roundRect(-r * 0.56, r * 0.2, r * 1.12, r * 0.28, r * 0.06); ctx.fillStyle = SOFT; ctx.fill();
    ball(ctx, -r * 0.1, r * 0.34, r * 0.12);
    arrow(ctx, r, r * 0.06, r * 0.34, r * 0.34, r * 0.34, 0.05);
  },
  // ---- Stoppen
  spot(ctx, r) {
    dot(ctx, 0, r * 0.04, r * 0.46, SOFT);
    line(ctx, r, 0.045);
    for (const k of [0.46, 0.28]) { ctx.beginPath(); ctx.arc(0, r * 0.04, r * k, 0, P * 2); ctx.stroke(); }
    for (const [x0, y0, x1, y1] of [[0, -0.56, 0, -0.34], [0, 0.42, 0, 0.64], [-0.6, 0.04, -0.38, 0.04], [0.38, 0.04, 0.6, 0.04]]) { ctx.beginPath(); ctx.moveTo(x0 * r, y0 * r); ctx.lineTo(x1 * r, y1 * r); ctx.stroke(); }
    ball(ctx, 0, r * 0.04, r * 0.15);
  },
  roll(ctx, r) {
    // Anschieben, rollen lassen, im Ziel liegen bleiben
    arrow(ctx, r, -r * 0.6, r * 0.3, -r * 0.4, r * 0.3, 0.06);
    ball(ctx, -r * 0.26, r * 0.3, r * 0.12);
    dashed(ctx, r, () => { ctx.moveTo(-r * 0.12, r * 0.24); ctx.quadraticCurveTo(r * 0.1, -r * 0.1, r * 0.3, -r * 0.18); });
    dot(ctx, r * 0.34, -r * 0.2, r * 0.22, SOFT);
    line(ctx, r, 0.05); ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.2, r * 0.22, 0, P * 2); ctx.stroke();
    dot(ctx, r * 0.34, -r * 0.2, r * 0.07);
  },
  // ---- Über Bande
  bandvr(ctx, r) {
    wall(ctx, r);
    dashed(ctx, r, () => { ctx.moveTo(-r * 0.38, r * 0.36); ctx.lineTo(0, -r * 0.46); ctx.lineTo(r * 0.38, r * 0.36); });
    head(ctx, r, r * 0.38, r * 0.36, Math.atan2(0.82, 0.38), 0.12);
    ball(ctx, -r * 0.38, r * 0.38, r * 0.12);
    // Vorhand und Rückhand: zwei kleine Schläger, einer gespiegelt
    stick(ctx, r * 0.6, -r * 0.56, r * 0.0, -r * 0.5, r * 0.3, 1);
    stick(ctx, r * 0.6, r * 0.56, r * 0.0, r * 0.5, r * 0.3, -1);
  },
  banddreieck(ctx, r) {
    wall(ctx, r);
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.36); ctx.lineTo(-r * 0.02, -r * 0.46); ctx.lineTo(r * 0.38, r * 0.36); ctx.closePath();
    ctx.fillStyle = SOFT; ctx.fill();
    line(ctx, r, 0.05); ctx.stroke();
    head(ctx, r, r * 0.0, r * 0.36, P, 0.12);
    sparkle(ctx, -r * 0.02, -r * 0.44, r * 0.1);
    ball(ctx, -r * 0.4, r * 0.36, r * 0.12);
  },
  bandzieher(ctx, r) {
    wall(ctx, r);
    line(ctx, r, 0.055);
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.48); ctx.lineTo(-r * 0.1, r * 0.34); ctx.lineTo(-r * 0.38, r * 0.18); ctx.lineTo(-r * 0.08, r * 0.04); ctx.stroke();
    dashed(ctx, r, () => { ctx.moveTo(-r * 0.08, r * 0.02); ctx.lineTo(r * 0.12, -r * 0.46); ctx.lineTo(r * 0.38, r * 0.2); });
    for (const [x, y] of [[-0.1, 0.34], [-0.38, 0.18]]) dot(ctx, x * r, y * r, r * 0.05, HALF);
    ball(ctx, -r * 0.08, r * 0.04, r * 0.11);
    dot(ctx, r * 0.4, r * 0.24, r * 0.1, SOFT);
  },
  bandstopp(ctx, r) {
    wall(ctx, r);
    dashed(ctx, r, () => { ctx.moveTo(-r * 0.4, r * 0.0); ctx.lineTo(-r * 0.06, -r * 0.46); ctx.lineTo(r * 0.18, r * 0.16); });
    dot(ctx, r * 0.22, r * 0.3, r * 0.22, SOFT);
    line(ctx, r, 0.05); ctx.beginPath(); ctx.arc(r * 0.22, r * 0.3, r * 0.22, 0, P * 2); ctx.stroke();
    ball(ctx, r * 0.22, r * 0.3, r * 0.12);
    line(ctx, r, 0.05); ctx.beginPath(); ctx.moveTo(r * 0.08, r * 0.6); ctx.lineTo(r * 0.36, r * 0.6); ctx.stroke();
  },
  bandwinkel(ctx, r) {
    wall(ctx, r);
    // schräger Weg, der Winkel als Bogen, das Zielfeld auf der anderen Seite
    dashed(ctx, r, () => { ctx.moveTo(-r * 0.46, r * 0.36); ctx.lineTo(-r * 0.06, -r * 0.46); ctx.lineTo(r * 0.36, r * 0.18); });
    line(ctx, r, 0.035, HALF);
    ctx.beginPath(); ctx.arc(-r * 0.06, -r * 0.46, r * 0.16, P * 0.36, P * 0.66); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(r * 0.2, r * 0.14, r * 0.34, r * 0.3, r * 0.05); ctx.fillStyle = SOFT; ctx.fill();
    line(ctx, r, 0.045); ctx.stroke();
    ball(ctx, -r * 0.46, r * 0.38, r * 0.12);
    dot(ctx, r * 0.37, r * 0.29, r * 0.05);
  },
  bandserie(ctx, r) {
    wall(ctx, r);
    for (const [x, a] of [[-0.36, 0.45], [-0.02, 0.7], [0.32, 1]]) {
      line(ctx, r, 0.045, `rgba(255,255,255,${a * 0.7})`);
      ctx.beginPath(); ctx.moveTo((x - 0.08) * r, r * 0.3); ctx.lineTo((x + 0.04) * r, -r * 0.46); ctx.lineTo((x + 0.14) * r, r * 0.3); ctx.stroke();
    }
    line(ctx, r, 0.05); ctx.setLineDash([r * 0.06, r * 0.05]);
    ctx.beginPath(); ctx.moveTo(-r * 0.56, r * 0.42); ctx.lineTo(r * 0.56, r * 0.42); ctx.stroke(); ctx.setLineDash([]);
    ball(ctx, r * 0.46, r * 0.24, r * 0.12);
  },
  banddoppel(ctx, r) {
    wall(ctx, r);
    dashed(ctx, r, () => { ctx.moveTo(-r * 0.42, r * 0.36); ctx.lineTo(-r * 0.1, -r * 0.46); ctx.lineTo(r * 0.26, -r * 0.02); });
    // loslaufen: Fußspuren zum leuchtenden Feld
    for (const [x, y] of [[-0.28, 0.42], [-0.12, 0.34], [0.04, 0.26], [0.16, 0.16]]) { ctx.beginPath(); ctx.ellipse(x * r, y * r, r * 0.035, r * 0.055, -0.9, 0, P * 2); ctx.fillStyle = HALF; ctx.fill(); }
    dot(ctx, r * 0.3, -r * 0.02, r * 0.18, SOFT);
    line(ctx, r, 0.045); ctx.beginPath(); ctx.arc(r * 0.3, -r * 0.02, r * 0.18, 0, P * 2); ctx.stroke();
    sparkle(ctx, r * 0.52, -r * 0.24, r * 0.08);
    ball(ctx, -r * 0.42, r * 0.38, r * 0.12);
  },
  bandfelder(ctx, r) {
    // Bande in drei Felder geteilt, das mittlere leuchtet und wird getroffen
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.roundRect((-0.62 + i * 0.42) * r, -r * 0.62, r * 0.38, r * 0.2, r * 0.04);
      ctx.fillStyle = i === 1 ? W : SOFT; ctx.fill();
      line(ctx, r, 0.035); ctx.stroke();
    }
    for (const [i, n] of [[0, 1], [2, 3]]) for (let k = 0; k < n; k++) dot(ctx, (-0.43 + i * 0.42 + (k - (n - 1) / 2) * 0.08) * r, -r * 0.52, r * 0.025, W);
    dashed(ctx, r, () => { ctx.moveTo(-r * 0.32, r * 0.4); ctx.lineTo(0, -r * 0.4); ctx.lineTo(r * 0.3, r * 0.3); });
    sparkle(ctx, 0, -r * 0.34, r * 0.1);
    ball(ctx, -r * 0.32, r * 0.4, r * 0.12);
  },
  bandhart(ctx, r) {
    wall(ctx, r);
    // Tachometer mit Zeiger im roten Bereich, darunter der Ball mit Tempostrichen
    line(ctx, r, 0.06); ctx.beginPath(); ctx.arc(0, r * 0.06, r * 0.3, P, 0); ctx.stroke();
    line(ctx, r, 0.03, HALF);
    for (let i = 0; i <= 4; i++) { const a = P + (i * P) / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.22, r * 0.06 + Math.sin(a) * r * 0.22); ctx.lineTo(Math.cos(a) * r * 0.27, r * 0.06 + Math.sin(a) * r * 0.27); ctx.stroke(); }
    line(ctx, r, 0.05); ctx.beginPath(); ctx.moveTo(0, r * 0.06); ctx.lineTo(Math.cos(-P * 0.2) * r * 0.24, r * 0.06 + Math.sin(-P * 0.2) * r * 0.24); ctx.stroke();
    dot(ctx, 0, r * 0.06, r * 0.05);
    line(ctx, r, 0.045, HALF);
    for (const y of [0.3, 0.4, 0.5]) { ctx.beginPath(); ctx.moveTo(-r * 0.46, r * y); ctx.lineTo(-r * 0.2, r * y); ctx.stroke(); }
    ball(ctx, -r * 0.06, r * 0.4, r * 0.12);
  },
  bandduell(ctx, r) {
    wall(ctx, r);
    dashed(ctx, r, () => { ctx.moveTo(0, -r * 0.44); ctx.lineTo(0, r * 0.56); }, 0.04);
    line(ctx, r, 0.05);
    ctx.beginPath(); ctx.moveTo(-r * 0.36, r * 0.3); ctx.lineTo(-r * 0.14, -r * 0.46); ctx.lineTo(r * 0.34, r * 0.18); ctx.stroke();
    head(ctx, r, r * 0.34, r * 0.18, Math.atan2(0.64, 0.48), 0.12);
    ball(ctx, -r * 0.36, r * 0.32, r * 0.12);
    // zwei Spieler: links voll, rechts zart
    dot(ctx, -r * 0.4, r * 0.06, r * 0.07);
    dot(ctx, r * 0.42, r * 0.38, r * 0.07, HALF);
  },
};

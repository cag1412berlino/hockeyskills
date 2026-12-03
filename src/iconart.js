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
  for (const s of [-1, 1]) {
    const x = s * r * 0.46, y = r * 0.3;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.15, y); ctx.lineTo(x, y - r * 0.42); ctx.lineTo(x + r * 0.15, y); ctx.closePath();
    ctx.fillStyle = SOFT; ctx.fill();
    line(ctx, r, 0.05); ctx.stroke();
    line(ctx, r, 0.06); ctx.beginPath(); ctx.moveTo(x - r * 0.08, y - r * 0.16); ctx.lineTo(x + r * 0.08, y - r * 0.16); ctx.stroke();
    line(ctx, r, 0.07); ctx.beginPath(); ctx.moveTo(x - r * 0.22, y); ctx.lineTo(x + r * 0.22, y); ctx.stroke();
  }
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

/** Schwierigkeit: 1 bis 3 Sterne im Bogen, darunter kleine Stufenbalken. */
export const levelStars = (n) => (ctx, r) => {
  const s = r * (n === 1 ? 0.3 : n === 2 ? 0.24 : 0.2);
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2;
    const x = k * s * 2.3, y = -r * 0.08 + Math.abs(k) * s * 0.55;
    star(ctx, x, y + s * 0.12, s * 1.06, SOFT, k * 0.18);
    star(ctx, x, y, s, W, k * 0.18);
  }
  // drei Balken: so viele voll, wie die Stufe schwer ist
  for (let i = 0; i < 3; i++) {
    const h = r * (0.08 + i * 0.05), x = (i - 1) * r * 0.16;
    ctx.beginPath(); ctx.roundRect(x - r * 0.055, r * 0.48 - h, r * 0.11, h, r * 0.025);
    ctx.fillStyle = i < n ? W : SOFT; ctx.fill();
  }
};

/** Tempo: Pfeilspitzen mit Fahrtwind. */
export const speedArrows = (n) => (ctx, r) => {
  const s = r * 0.2;
  line(ctx, r, 0.045, HALF);
  for (const [y, len] of [[-0.14, 0.18], [0, 0.26], [0.14, 0.18]]) {
    const x0 = -((n - 1) / 2) * s * 1.5 - s * 0.9;
    ctx.beginPath(); ctx.moveTo(x0 - r * len, r * y); ctx.lineTo(x0, r * y); ctx.stroke();
  }
  line(ctx, r, 0.09);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * s * 1.5;
    ctx.beginPath(); ctx.moveTo(x - s * 0.5, -s); ctx.lineTo(x + s * 0.5, 0); ctx.lineTo(x - s * 0.5, s); ctx.stroke();
  }
};

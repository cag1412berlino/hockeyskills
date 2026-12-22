// Bilder der Sammelstücke (assets/sammlung/<id>.webp, gezeichnet von tools/sammlung.js) und die
// gezeichnete Schatzkiste. Die Bilder laufen durch den Farbschutz (Farben nahe der Ballfarbe werden
// entsättigt, wie bei Robin und den Malbildern), damit die Kamera nichts im Bild für den Ball hält.
// Für noch nicht gefundene Stücke gibt es eine graue, abgedunkelte Fassung.
import { guardPixels } from './coachfigure.js';
import { ballKey, safeHue } from './themes.js';

const DIR = 'assets/sammlung/';
const SIZE = 256;
const art = new Map(); // id -> { img, ok, color: { key, canvas }, shadow }

function entry(id) {
  let e = art.get(id);
  if (e) return e;
  e = { ok: false, color: null, shadow: null };
  art.set(id, e);
  if (typeof Image === 'undefined' || typeof document === 'undefined') return e;
  e.img = new Image();
  e.img.onload = () => { e.ok = true; };
  e.img.src = `${DIR}${id}.webp`;
  return e;
}

function canvas() {
  return Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
}

/** Bild eines Sammelstücks: farbig (gefunden) oder grau (fehlt). null, solange es lädt. */
export function treasureArt(id, owned = true) {
  const e = entry(id);
  if (!e.ok) return null;
  if (owned) {
    const key = ballKey();
    if (e.color?.key === key) return e.color.canvas;
    const c = canvas();
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(e.img, 0, 0, SIZE, SIZE);
    try {
      const px = g.getImageData(0, 0, SIZE, SIZE);
      if (guardPixels(px.data)) g.putImageData(px, 0, 0);
    } catch { /* Bild nicht lesbar: ohne Farbschutz */ }
    e.color = { key, canvas: c };
    return c;
  }
  if (!e.shadow) {
    // noch nicht gefunden: grau und abgedunkelt – man sieht, was es zu holen gibt
    const c = canvas();
    const g = c.getContext('2d');
    g.filter = 'grayscale(1) brightness(0.5) contrast(1.1)';
    g.drawImage(e.img, 0, 0, SIZE, SIZE);
    e.shadow = c;
  }
  return e.shadow;
}

/** Bilder schon mal laden (z. B. eine ganze Serie, bevor sie gezeigt wird). */
export function preloadTreasures(ids) {
  for (const id of ids) entry(id);
}

// ---------- Die Schatzkiste ----------

/** Farben je Kiste: 1 blau, 2 silbern, 3 golden, 4 Diamant. */
export const CHEST_LOOK = [
  null,
  { body: '#2457e0', dark: '#1a40ad', light: '#5a86f2', band: '#c4cedd', bandD: '#8793ab', lock: '#eef2f8', ray: '#9fc0ff' },
  { body: '#c4cedd', dark: '#8793ab', light: '#eef2f8', band: '#2457e0', bandD: '#1a40ad', lock: '#ffffff', ray: '#eef2f8' },
  { body: '#e3b54a', dark: '#a9781f', light: '#ffe7a6', band: '#2457e0', bandD: '#13245e', lock: '#ffffff', ray: '#ffe7a6' },
  { body: '#4fd0ff', dark: '#1b8fc8', light: '#c9f2ff', band: '#7b55e8', bandD: '#4e33b0', lock: '#ffffff', ray: '#c9f2ff' },
];
const INK = '#0b1233';

/**
 * Die Goldkiste, wenn Gold zu nah an der Ballfarbe liegt (gelber oder oranger Ball): Der Farbschutz
 * würde sie sonst pink oder grün färben. Dann ist sie ein warmes, mattes Gold mit wenig Sättigung –
 * das lässt der Farbschutz, wie es ist. Erkennbar bleibt sie an der Krone vorn.
 */
const GOLD_SAFE = { body: 'hsl(44 17% 70%)', dark: 'hsl(40 17% 46%)', light: 'hsl(46 17% 92%)', band: '#2457e0', bandD: '#13245e', lock: '#ffffff', ray: 'hsl(46 17% 92%)' };

/** Das Aussehen einer Kiste (die Goldkiste weicht bei gelbem oder orangem Ball aus, siehe GOLD_SAFE). */
export function chestLook(tier) {
  if (tier === 3 && Math.round(safeHue(44)) !== 44) return GOLD_SAFE;
  return CHEST_LOOK[tier] ?? CHEST_LOOK[1];
}

/** Kleine weiße Krone (Kennzeichen der Goldkiste), Mittelpunkt (x, y), Breite ≈ 2·r. */
function crownMark(ctx, x, y, r, lw) {
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.45);
  ctx.lineTo(x - r * 1.05, y - r * 0.55);
  ctx.lineTo(x - r * 0.45, y - r * 0.05);
  ctx.lineTo(x, y - r * 0.75);
  ctx.lineTo(x + r * 0.45, y - r * 0.05);
  ctx.lineTo(x + r * 1.05, y - r * 0.55);
  ctx.lineTo(x + r, y + r * 0.45);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Zeichnet eine Schatzkiste mit Mittelpunkt (0, 0) in der Größe s (Breite ≈ 2·s).
 * lid: 0 = zu, 1 = ganz offen. light: 0…1, wie stark es aus der Kiste leuchtet.
 */
export function drawChest(ctx, tier, s, lid = 0, light = 0, time = 0) {
  const L = chestLook(tier);
  const lw = Math.max(2, s * 0.07);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const top = -s * 0.15; // Oberkante des Kastens
  // Licht aus der offenen Kiste: Strahlen nach oben
  if (light > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, light);
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI / 2 + (k - 4) * 0.2 + Math.sin(time * 2 + k) * 0.03;
      const len = s * (2.6 + 0.6 * Math.sin(time * 3 + k * 1.7)) * light;
      ctx.beginPath();
      ctx.moveTo(-s * 0.7 + k * s * 0.175, top);
      ctx.lineTo(Math.cos(a - 0.07) * len, top + Math.sin(a - 0.07) * len);
      ctx.lineTo(Math.cos(a + 0.07) * len, top + Math.sin(a + 0.07) * len);
      ctx.closePath();
      ctx.fillStyle = k % 2 ? L.ray : '#ffffff';
      ctx.globalAlpha = Math.min(1, light) * (k % 2 ? 0.45 : 0.3);
      ctx.fill();
    }
    ctx.restore();
  }
  const open = Math.max(0, Math.min(1, lid));
  const lh = s * 0.62;
  // offener Deckel steht hinter dem Kasten
  if (open >= 0.5) {
    const k = (open - 0.5) * 2;
    const back = (inset) => {
      const hgt = lh * (0.6 + 0.75 * k) - inset;
      ctx.beginPath();
      ctx.moveTo(-s * 0.98 + inset, top - inset * 0.3);
      ctx.lineTo(-s * 0.9 + inset, top - hgt * 0.7);
      ctx.quadraticCurveTo(-s * 0.85 + inset, top - hgt, 0, top - hgt);
      ctx.quadraticCurveTo(s * 0.85 - inset, top - hgt, s * 0.9 - inset, top - hgt * 0.7);
      ctx.lineTo(s * 0.98 - inset, top - inset * 0.3);
      ctx.closePath();
    };
    back(0);
    ctx.fillStyle = L.dark;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.stroke();
    back(s * 0.12);
    ctx.fillStyle = '#13245e';
    ctx.fill();
    for (const x of [-0.62, 0.42]) {
      ctx.beginPath();
      ctx.roundRect(s * x, top - lh * (0.6 + 0.75 * k) * 0.78, s * 0.2, lh * (0.6 + 0.75 * k) * 0.78, s * 0.03);
      ctx.fillStyle = L.band;
      ctx.fill();
      ctx.lineWidth = lw * 0.7;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }
  // Kasten
  rrect(ctx, -s, top, s * 2, s * 1.05, s * 0.12);
  ctx.fillStyle = L.dark;
  ctx.fill();
  rrect(ctx, -s, top, s * 1.82, s * 0.92, s * 0.12);
  ctx.fillStyle = L.body;
  ctx.fill();
  rrect(ctx, -s, top, s * 2, s * 1.05, s * 0.12);
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Innenraum, wenn offen: dunkel, mit Leuchten
  if (lid > 0.05) {
    ctx.beginPath();
    ctx.ellipse(0, top, s * 0.92, s * 0.16 * Math.min(1, lid * 2), 0, Math.PI, 0);
    ctx.fillStyle = light > 0 ? '#ffffff' : '#050a1a';
    ctx.fill();
  }
  // Beschläge: zwei senkrechte Bänder und eins quer
  for (const x of [-0.72, 0.52]) {
    rrect(ctx, s * x, top, s * 0.2, s * 1.05, s * 0.03);
    ctx.fillStyle = L.band;
    ctx.fill();
    ctx.lineWidth = lw * 0.7;
    ctx.stroke();
  }
  rrect(ctx, -s, top + s * 0.62, s * 2, s * 0.14, 0);
  ctx.fillStyle = L.bandD;
  ctx.fill();
  ctx.lineWidth = lw * 0.7;
  ctx.stroke();
  // Deckel: erst hebt er sich und kippt, dann steht er offen nach hinten (man sieht seine Innenseite)
  if (open < 0.5) {
    ctx.save();
    ctx.translate(-s, top);
    ctx.rotate(-open * 0.7);
    ctx.translate(s, -open * s * 0.3);
    const dome = () => {
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.lineTo(-s, -lh * 0.45);
      ctx.quadraticCurveTo(-s, -lh, 0, -lh);
      ctx.quadraticCurveTo(s, -lh, s, -lh * 0.45);
      ctx.lineTo(s, 0);
      ctx.closePath();
    };
    dome();
    ctx.fillStyle = L.body;
    ctx.fill();
    // Glanz auf dem Deckel
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, -lh * 0.5);
    ctx.quadraticCurveTo(-s * 0.75, -lh * 0.88, -s * 0.1, -lh * 0.9);
    ctx.lineWidth = lw * 1.1;
    ctx.strokeStyle = L.light;
    ctx.stroke();
    dome();
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.stroke();
    for (const x of [-0.72, 0.52]) {
      ctx.beginPath();
      ctx.moveTo(s * x, 0);
      ctx.lineTo(s * x, -lh * (x < 0 ? 0.62 : 0.7));
      ctx.lineTo(s * (x + 0.2), -lh * (x < 0 ? 0.72 : 0.62));
      ctx.lineTo(s * (x + 0.2), 0);
      ctx.closePath();
      ctx.fillStyle = L.band;
      ctx.fill();
      ctx.lineWidth = lw * 0.7;
      ctx.stroke();
    }
    ctx.restore();
  }
  // Schloss vorne
  if (lid < 0.5) {
    rrect(ctx, -s * 0.17, top - s * 0.1, s * 0.34, s * 0.4, s * 0.08);
    ctx.fillStyle = L.lock;
    ctx.fill();
    ctx.lineWidth = lw * 0.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, top + s * 0.06, s * 0.05, 0, Math.PI * 2);
    ctx.moveTo(0, top + s * 0.08);
    ctx.lineTo(0, top + s * 0.18);
    ctx.lineWidth = lw * 0.6;
    ctx.stroke();
  }
  // Goldkiste: eine Krone vorn (geschlossen unter dem Schloss, offen mitten auf dem Kasten)
  if (tier === 3) crownMark(ctx, 0, top + s * (lid < 0.5 ? 0.46 : 0.3), s * 0.26, lw * 0.6);
  // Diamant-Kiste: Edelsteine auf den Bändern
  if (tier === 4) {
    for (const [x, y] of [[-0.62, 0.3], [0.62, 0.3]]) {
      ctx.beginPath();
      ctx.moveTo(s * x, top + s * (y - 0.1));
      ctx.lineTo(s * (x + 0.08), top + s * y);
      ctx.lineTo(s * x, top + s * (y + 0.1));
      ctx.lineTo(s * (x - 0.08), top + s * y);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = lw * 0.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

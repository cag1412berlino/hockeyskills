// Alle Figuren: freundliche Wesen und Sammelstücke der Themenwelten, die Bösewichte
// und der Trainer als Maskottchen.
import { theme, glow, noGlow, tone, star } from './draw.js';
import { pauseLight } from './colorguard.js';
import { drawSprite } from './sprites.js';

/** Zwei Augen, die in Richtung (lookX, lookY) schauen. */
export function eyes(ctx, x, y, r, lookX, lookY, angry = false) {
  const d = Math.hypot(lookX - x, lookY - y) || 1;
  const px = ((lookX - x) / d) * r * 0.06, py = ((lookY - y) / d) * r * 0.06;
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.27, ey = y - r * 0.08;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(ex, ey, r * 0.16, r * 0.185, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1026';
    ctx.beginPath();
    ctx.arc(ex + px, ey + py, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
    // Glanzpunkt im Auge
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex + px - r * 0.03, ey + py - r * 0.035, r * 0.028, 0, Math.PI * 2);
    ctx.fill();
    if (angry) {
      // schräge Augenbraue
      ctx.strokeStyle = '#0b1026';
      ctx.lineWidth = r * 0.06;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - s * r * 0.2, ey - r * 0.16);
      ctx.lineTo(ex + s * r * 0.19, ey - r * 0.3);
      ctx.stroke();
    }
  }
}

/** Leuchtende Kugel mit weichem Verlauf, Randlicht und Glanz; mit look = {x, y} bekommt sie Augen. */
/** Verspielt: Blume mit sechs runden Blütenblättern in der Farbe color und heller Mitte (mit Augen, wenn sie schaut). */
export function flower(ctx, x, y, r, color, look = null) {
  const sway = Math.sin(performance.now() / 600 + x * 0.01) * 0.12;
  for (let i = 0; i < 6; i++) {
    const a = sway + (i * Math.PI) / 3;
    const px = x + Math.cos(a) * r * 0.6, py = y + Math.sin(a) * r * 0.6;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
    // helleres Inneres und eine feine Ader geben jedem Blütenblatt Form
    ctx.fillStyle = tone(color, 76);
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66, r * 0.24, r * 0.15, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.strokeStyle = tone(color, 34);
  ctx.stroke();
  if (look) eyes(ctx, x, y + r * 0.02, r * 0.62, look.x, look.y);
}

/** Verspielt: Schmetterling, der mit den Flügeln schlägt. */
export function butterfly(ctx, x, y, r, color, look = null) {
  const flap = 0.5 + 0.5 * Math.abs(Math.sin(performance.now() / 140 + x * 0.02));
  ctx.save();
  ctx.translate(x, y);
  for (const side of [-1, 1]) {
    // oberer und unterer Flügel
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(side * r * 0.5 * flap, -r * 0.22, r * 0.52 * flap, r * 0.62, side * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone(color, 74);
    ctx.beginPath();
    ctx.ellipse(side * r * 0.4 * flap, r * 0.44, r * 0.38 * flap, r * 0.4, side * -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Zeichnung auf dem Flügel: dunkler Rand außen, weißer Tupfen und ein kleiner zweiter
    ctx.strokeStyle = tone(color, 36);
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.beginPath();
    ctx.ellipse(side * r * 0.5 * flap, -r * 0.22, r * 0.52 * flap, r * 0.62, side * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(side * r * 0.56 * flap, -r * 0.3, r * 0.14 * flap, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * r * 0.42 * flap, r * 0.46, r * 0.08 * flap, 0, Math.PI * 2);
    ctx.fill();
  }
  // Körper und Fühler
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, r * 0.16);
  ctx.beginPath(); ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 0.62); ctx.stroke();
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.5); ctx.quadraticCurveTo(-r * 0.12, -r * 0.9, -r * 0.3, -r * 0.95);
  ctx.moveTo(0, -r * 0.5); ctx.quadraticCurveTo(r * 0.12, -r * 0.9, r * 0.3, -r * 0.95);
  ctx.stroke();
  ctx.restore();
  if (look) eyes(ctx, x, y - r * 0.3, r * 0.4, look.x, look.y);
}

export function orb(ctx, x, y, r, color, look = null) {
  // gezeichnete Kugel, eingefärbt; mit Augen, wenn sie schaut (vor den Motiven: einheitliches Design)
  if (drawSprite(ctx, 'orb', x, y, r * 3.0, { tint: color })) {
    if (look) eyes(ctx, x, y + r * 0.05, r, look.x, look.y);
    return;
  }
  const motif = MOTIFS[theme.figures];
  if (motif) return motif.orb(ctx, x, y, r, color, look);
  const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.34, r * 0.05, x, y, r);
  g.addColorStop(0, tone(color, 84));
  g.addColorStop(0.35, tone(color, 62));
  g.addColorStop(0.8, tone(color, 42));
  g.addColorStop(1, tone(color, 26));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  glow(ctx, color, 30);
  ctx.fill();
  noGlow(ctx);
  // feines Randlicht unten
  ctx.beginPath();
  ctx.arc(x, y, r * 0.93, Math.PI * 0.18, Math.PI * 0.82);
  ctx.lineWidth = r * 0.035;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.stroke();
  // Glanz oben links
  ctx.beginPath();
  ctx.ellipse(x - r * 0.34, y - r * 0.52, r * 0.2, r * 0.09, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
  if (look) eyes(ctx, x, y + r * 0.05, r, look.x, look.y);
}

/** Gefahr sieht in allen Spielen gleich aus: ein weißgrauer Kugelfisch mit weichen Stacheln. */
export function hazard(ctx, x, y, r, rot = 0, look = null) {
  if (drawSprite(ctx, 'spike', x, y, r * 2.75, { rot: Math.sin(rot) * 0.25 })) return;
  VILLAIN_SHAPES.spike(ctx, x, y, r, rot / 2, look);
}

// ---------- Wesen und Sammelstücke der Themenwelten ----------

/**
 * Freundliches Wesen der aktuellen Welt (das, was man treffen oder einsammeln soll):
 * im Weltraum ein kleiner Außerirdischer, unter Wasser ein Fisch, im Eis ein Schneewesen,
 * im Nachtwald ein Glühkäfer. Der Körper ist immer eine Kugel mit Radius r in der Farbe color.
 */
export function creature(...args) {
  // einheitliches Design: gezeichnete Kugel (eingefärbt) mit Augen, wenn geladen
  const [ctx, x, y, r, color, look] = args;
  if (drawSprite(ctx, 'orb', x, y, r * 3.0, { tint: color })) {
    if (look) eyes(ctx, x, y + r * 0.05, r, look.x, look.y);
    return;
  }
  const motif = MOTIFS[theme.figures];
  if (motif?.creature) return motif.creature(...args);
  // Motive, die eine vorhandene Themenwelt nutzen (Weltraum, Dschungel): deren Wesen zeichnen
  if (motif?.world) return asWorld(motif.world, () => worldCreature(...args));
  return worldCreature(...args);
}

function worldCreature(ctx, x, y, r, color, look = null, time = 0) {
  const light = tone(color, 74), dark = tone(color, 34);
  ctx.lineCap = 'round';
  if (theme.world === 'sea') {
    // Schwanzflosse auf der Seite, von der der Ball nicht kommt, dazu Rückenflosse
    const s = look && look.x < x ? 1 : -1;
    const wag = Math.sin(time * 9 + x) * r * 0.12;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(x + s * r * 0.8, y);
    ctx.lineTo(x + s * r * 1.5, y - r * 0.5 + wag);
    ctx.lineTo(x + s * r * 1.32, y);
    ctx.lineTo(x + s * r * 1.5, y + r * 0.5 + wag);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.35, y - r * 0.85); ctx.quadraticCurveTo(x, y - r * 1.5, x + r * 0.4, y - r * 0.82);
    ctx.fill();
  } else if (theme.world === 'ice') {
    // runde Ohren und ein weißer Schal
    for (const s of [-1, 1]) orb(ctx, x + s * r * 0.66, y - r * 0.7, r * 0.3, color);
  } else if (theme.world === 'jungle') {
    // schwirrende Flügel und Fühler
    const flap = 0.55 + 0.35 * Math.sin(time * 26 + y);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + s * r * 0.75, y - r * 0.6, r * 0.62, r * 0.3 * flap, s * -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (theme.world === 'space' || theme.world === 'jungle') {
    // Fühler mit Kugeln (Außerirdischer) bzw. feine Fühler (Käfer)
    const bob = Math.sin(time * 5 + x) * r * 0.06;
    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.3, y - r * 0.9);
      ctx.quadraticCurveTo(x + s * r * 0.36, y - r * 1.25, x + s * r * 0.56 + bob, y - r * 1.38);
      ctx.stroke();
      if (theme.world === 'space') {
        ctx.fillStyle = light;
        ctx.beginPath(); ctx.arc(x + s * r * 0.56 + bob, y - r * 1.38, r * 0.1, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  orb(ctx, x, y, r, color, look);
  if (theme.world === 'ice') {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.96, Math.PI * 0.2, Math.PI * 0.8);
    ctx.lineWidth = r * 0.16;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();
  }
}

/**
 * Sammelstück der aktuellen Welt: Stern (Weltraum), Muschel (Unterwasser),
 * Kristall (Eis) oder Blüte (Nachtwald). rot dreht bzw. bewegt es.
 */
export function collectible(...args) {
  // einheitliches Design: gezeichneter Stern (eingefärbt), wenn geladen
  const [ctx, x, y, r, color, rot = 0] = args;
  if (drawSprite(ctx, 'star', x, y, r * 2.6, { tint: color, rot: Math.sin(rot) * 0.2 })) return;
  const motif = MOTIFS[theme.figures];
  if (motif?.collectible) return motif.collectible(...args);
  if (motif?.world) return asWorld(motif.world, () => worldCollectible(...args));
  return worldCollectible(...args);
}

function worldCollectible(ctx, x, y, r, color, rot = 0) {
  if (theme.world === 'sea') {
    // Muschel: Fächer mit Rillen
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.8);
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (1.08 + (0.84 * i) / 10);
      const rr = r * (i % 2 ? 0.94 : 1.04);
      ctx.lineTo(x + Math.cos(a) * rr, y + r * 0.25 + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.beginPath();
    for (let i = 1; i < 10; i += 2) {
      const a = Math.PI * (1.08 + (0.84 * i) / 10);
      ctx.moveTo(x, y + r * 0.7); ctx.lineTo(x + Math.cos(a) * r * 0.88, y + r * 0.25 + Math.sin(a) * r * 0.88);
    }
    ctx.stroke();
  } else if (theme.world === 'ice') {
    // Kristall: geschliffener Edelstein
    const w = r * 0.8, sway = Math.sin(rot * 2) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(w, -r * 0.3); ctx.lineTo(0, r); ctx.lineTo(-w, -r * 0.3);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(w, -r * 0.3); ctx.lineTo(0, -r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-w, -r * 0.3); ctx.lineTo(w, -r * 0.3);
    ctx.moveTo(0, -r); ctx.lineTo(0, r);
    ctx.stroke();
    ctx.restore();
  } else if (theme.world === 'jungle') {
    // Blüte mit fünf Blättern
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const a = rot * 0.5 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.32, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, r * 0.24, 0, Math.PI * 2); ctx.fill();
  } else if (!drawSprite(ctx, 'star', x, y, r * 2.6, { tint: color, rot: Math.sin(rot) * 0.2 })) {
    star(ctx, x, y, r, color, rot);
  }
}

// ---------- Bösewichte ----------
// Freche kleine Quatschmonster statt finsterer Gestalten: rund, mit großen Kulleraugen, roten Bäckchen
// und einem schelmischen Grinsen. Sie bleiben weißgrau mit dunkler Kontur – so erkennt man in jedem
// Spiel sofort: Dem weicht man aus. Die Gesichter werden immer in Originalfarben gemalt (auch im
// weißen Modus), damit Augen nicht zum Negativ werden.

const INK = '#1b2140';

/** Weicher Grauverlauf mit dunkler Kontur für den gerade angelegten Pfad. */
function villainSkin(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r * 1.1);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#d9dcea');
  g.addColorStop(1, '#9ea3bd');
  ctx.fillStyle = g;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  glow(ctx, '#fff', 14);
  ctx.fill();
  noGlow(ctx);
  ctx.lineWidth = Math.max(2, r * 0.07);
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Glanzfleck oben links: macht die Figur weich und rund. */
function shine(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.42, y - r * 0.48, r * 0.16, r * 0.09, -0.7, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Freundlich-freches Gesicht: große Kulleraugen mit zwei Glanzpunkten, schelmisch schräge Brauen,
 * rote Bäckchen und ein Mund. mouth: 'grin' (mit Zähnchen), 'tongue', 'o', 'pout'.
 */
function face(ctx, x, y, r, look, mouth = 'grin', one = false) {
  pauseLight(() => {
    const lx = look?.x ?? x, ly = look?.y ?? y + 1;
    const d = Math.hypot(lx - x, ly - y) || 1;
    const px = ((lx - x) / d) * r * 0.07, py = ((ly - y) / d) * r * 0.07;
    const eyesAt = one ? [[0, r * 0.3]] : [[-r * 0.3, r * 0.2], [r * 0.3, r * 0.2]];
    for (const [ox, er] of eyesAt) {
      const ex = x + ox, ey = y - r * 0.12;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = r * 0.045;
      ctx.beginPath();
      ctx.ellipse(ex, ey, er, er * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + px, ey + py + er * 0.12, er * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex + px - er * 0.2, ey + py - er * 0.1, er * 0.2, 0, Math.PI * 2);
      ctx.arc(ex + px + er * 0.2, ey + py + er * 0.3, er * 0.09, 0, Math.PI * 2);
      ctx.fill();
      // schelmische Braue: leicht schräg, aber nicht böse
      const s = one ? 1 : Math.sign(ox);
      ctx.strokeStyle = INK;
      ctx.lineCap = 'round';
      ctx.lineWidth = r * 0.06;
      ctx.beginPath();
      if (one) ctx.arc(ex, ey - er * 0.2, er * 1.25, Math.PI * 1.3, Math.PI * 1.7);
      else { ctx.moveTo(ex - s * er * 0.85, ey - er * 1.35); ctx.quadraticCurveTo(ex, ey - er * 1.75, ex + s * er * 0.9, ey - er * 1.55); }
      ctx.stroke();
    }
    // Bäckchen
    ctx.fillStyle = 'rgba(255,120,150,0.45)';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + sx * r * 0.52, y + r * 0.2, r * 0.13, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mund
    const my = y + r * 0.3;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = r * 0.055;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mouth === 'o') {
      ctx.ellipse(x, my + r * 0.03, r * 0.08, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mouth === 'pout') {
      ctx.moveTo(x - r * 0.16, my + r * 0.06);
      ctx.quadraticCurveTo(x, my - r * 0.06, x + r * 0.16, my + r * 0.06);
      ctx.stroke();
      // zwei kleine Hauer von unten
      ctx.fillStyle = '#fff';
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + sx * r * 0.1, my + r * 0.02);
        ctx.lineTo(x + sx * r * 0.14, my - r * 0.1);
        ctx.lineTo(x + sx * r * 0.18, my + r * 0.04);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = r * 0.025;
        ctx.stroke();
      }
    } else {
      // breites Grinsen
      ctx.moveTo(x - r * 0.22, my - r * 0.02);
      ctx.quadraticCurveTo(x, my + r * 0.2, x + r * 0.22, my - r * 0.02);
      ctx.quadraticCurveTo(x, my + r * 0.06, x - r * 0.22, my - r * 0.02);
      ctx.fill();
      if (mouth === 'tongue') {
        ctx.fillStyle = '#ff7f9e';
        ctx.beginPath();
        ctx.ellipse(x + r * 0.06, my + r * 0.12, r * 0.08, r * 0.07, 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // ein frecher Zahn
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(x - r * 0.1, my + r * 0.045);
        ctx.lineTo(x - r * 0.02, my + r * 0.055);
        ctx.lineTo(x - r * 0.06, my + r * 0.13);
        ctx.closePath();
        ctx.fill();
      }
    }
  });
}

const VILLAIN_SHAPES = {
  /** Kugelfisch: rund aufgeplustert mit weichen, kurzen Stacheln. */
  spike(ctx, x, y, r, t, look) {
    const puff = 1 + 0.04 * Math.sin(t * 4);
    const n = 12, rot = t * 0.8;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = rot + ((i + 0.5) / n) * Math.PI * 2, a2 = rot + ((i + 1) / n) * Math.PI * 2;
      if (!i) ctx.moveTo(x + Math.cos(a0) * r * 0.74 * puff, y + Math.sin(a0) * r * 0.74 * puff);
      ctx.lineTo(x + Math.cos(a1) * r * 1.02 * puff, y + Math.sin(a1) * r * 1.02 * puff);
      ctx.lineTo(x + Math.cos(a2) * r * 0.74 * puff, y + Math.sin(a2) * r * 0.74 * puff);
    }
    ctx.closePath();
    villainSkin(ctx, x, y, r * 0.85);
    shine(ctx, x, y, r * 0.8);
    face(ctx, x, y + r * 0.04, r * 0.8, look, 'o');
  },

  /** Brummel: ein knuddeliger Brummbär mit kleinen runden Hörnchen und Schmollmund. */
  brute(ctx, x, y, r, t, look) {
    const bob = Math.sin(t * 5) * r * 0.04;
    const squash = 1 + Math.sin(t * 5) * 0.03;
    // Hörnchen
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.32, y - r * 0.66 + bob);
      ctx.quadraticCurveTo(x + s * r * 0.62, y - r * 1.3 + bob, x + s * r * 0.8, y - r * 0.55 + bob);
      ctx.closePath();
      villainSkin(ctx, x, y, r);
    }
    // Ärmchen mit runden Fäustchen
    for (const s of [-1, 1]) {
      const wave = Math.sin(t * 6 + s) * r * 0.08;
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.82, y + r * 0.2 + bob);
      ctx.quadraticCurveTo(x + s * r * 1.12, y + r * 0.05 + wave, x + s * r * 1.08, y - r * 0.18 + wave);
      ctx.lineWidth = r * 0.17; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = r * 0.09; ctx.strokeStyle = '#d9dcea'; ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + s * r * 1.08, y - r * 0.22 + wave, r * 0.11, 0, Math.PI * 2);
      villainSkin(ctx, x + s * r * 1.08, y - r * 0.22 + wave, r * 0.11);
    }
    // Körper: dicke, weiche Bohne
    ctx.beginPath();
    ctx.ellipse(x, y + bob, r * 0.9 * squash, r * 0.82 / squash, 0, 0, Math.PI * 2);
    villainSkin(ctx, x, y, r);
    shine(ctx, x, y + bob, r);
    face(ctx, x, y + bob, r, look, 'pout');
  },

  /** Glibber: ein glänzender Wackelpudding mit einem großen Auge und frecher Zunge. */
  blob(ctx, x, y, r, t, look) {
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const drip = Math.sin(a) > 0.3 ? Math.max(0, Math.cos(a * 3 + Math.PI)) * 0.14 : 0;
      const rr = r * (0.86 + 0.05 * Math.sin(a * 3 + t * 3) + drip * (0.8 + 0.2 * Math.sin(t * 4 + a)));
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.95);
    }
    ctx.closePath();
    villainSkin(ctx, x, y, r);
    shine(ctx, x, y, r);
    face(ctx, x, y, r, look, 'tongue', true);
  },

  /** Flitzer: ein kleiner Komet mit Windfrisur, zeigt in Flugrichtung. */
  dart(ctx, x, y, r, t, look, dir = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir);
    // Fahrtwind
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 0.07;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    for (const [oy, len] of [[-0.45, 0.45], [0, 0.7], [0.45, 0.45]]) {
      const flick = 0.2 * Math.sin(t * 14 + oy * 5);
      ctx.beginPath();
      ctx.moveTo(-r * 1.05, r * oy);
      ctx.lineTo(-r * (1.05 + len + flick), r * oy);
      ctx.stroke();
    }
    // Tropfenform mit wehendem Schopf
    ctx.beginPath();
    ctx.moveTo(-r * 1.0, -r * 0.2);
    ctx.quadraticCurveTo(-r * 0.6, -r * 0.95, r * 0.25, -r * 0.78);
    ctx.quadraticCurveTo(r * 1.0, -r * 0.62, r * 0.98, 0);
    ctx.quadraticCurveTo(r * 1.0, r * 0.75, r * 0.1, r * 0.8);
    ctx.quadraticCurveTo(-r * 0.6, r * 0.85, -r * 1.0, r * 0.2);
    ctx.quadraticCurveTo(-r * 0.75, 0, -r * 1.0, -r * 0.2);
    ctx.closePath();
    villainSkin(ctx, 0, 0, r);
    ctx.restore();
    // Gesicht bleibt aufrecht und schaut in Flugrichtung
    const fx = x + Math.cos(dir) * r * 0.28, fy = y + Math.sin(dir) * r * 0.28;
    face(ctx, fx, fy, r * 0.78, look ?? { x: x + Math.cos(dir) * 100, y: y + Math.sin(dir) * 100 }, 'grin');
  },

  /** Krabbel: eine flauschige kleine Spinne mit acht Beinchen und Schuhen. */
  crawler(ctx, x, y, r, t, look) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1;
      const k = (i % 4) - 1.5;
      const step = Math.sin(t * 12 + i * 1.7) * 0.12;
      const hx = x + s * r * 0.55, hy = y + k * r * 0.22;
      const kx = x + s * r * 1.0, ky = y + k * r * 0.32 - r * 0.32 + step * r;
      const fx = x + s * r * 1.2, fy = y + k * r * 0.42 + r * 0.25 + step * r;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(kx, ky - r * 0.1, kx, ky);
      ctx.quadraticCurveTo(kx + s * r * 0.15, ky + r * 0.15, fx, fy);
      ctx.lineWidth = r * 0.13;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = r * 0.07;
      ctx.strokeStyle = '#d9dcea';
      ctx.stroke();
      // Schühchen
      ctx.beginPath();
      ctx.ellipse(fx + s * r * 0.03, fy + r * 0.02, r * 0.09, r * 0.06, 0, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
    // flauschiger Körper (Wuschelrand)
    ctx.beginPath();
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.7 + 0.04 * Math.sin(a * 11 + t * 2));
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.94);
    }
    ctx.closePath();
    villainSkin(ctx, x, y, r * 0.72);
    shine(ctx, x, y, r * 0.72);
    face(ctx, x, y + r * 0.02, r * 0.72, look, 'grin');
  },

  /** Wirbel: ein kreiselnder Wirbelwind mit runden Zacken und vergnügtem Gesicht. */
  saw(ctx, x, y, r, t, look) {
    const rot = t * 5;
    const n = 8;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2, b = rot + ((i + 1) / n) * Math.PI * 2;
      if (!i) ctx.moveTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
      ctx.quadraticCurveTo(x + Math.cos(a + 0.25) * r * 1.05, y + Math.sin(a + 0.25) * r * 1.05, x + Math.cos(b - 0.1) * r * 0.95, y + Math.sin(b - 0.1) * r * 0.95);
      ctx.quadraticCurveTo(x + Math.cos(b - 0.05) * r * 0.8, y + Math.sin(b - 0.05) * r * 0.8, x + Math.cos(b) * r * 0.72, y + Math.sin(b) * r * 0.72);
    }
    ctx.closePath();
    villainSkin(ctx, x, y, r);
    // innerer Ring
    ctx.beginPath();
    ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
    face(ctx, x, y, r * 0.66, look, 'grin');
  },
};

export const VILLAINS = Object.keys(VILLAIN_SHAPES);

/** Zufälliger Bösewicht. */
export function randomVillain() {
  return VILLAINS[Math.floor(Math.random() * VILLAINS.length)];
}

/**
 * Zeichnet einen Bösewicht. kind: 'spike', 'brute', 'blob', 'dart', 'crawler' oder 'saw'.
 * time bewegt ihn, look = {x, y} ist, wohin er schaut, dir die Flugrichtung (nur für 'dart').
 */
export function villain(ctx, kind, x, y, r, time = 0, look = null, dir = 0) {
  // gezeichnete Figur, wenn geladen (der Flitzer zeigt in Flugrichtung, Stachelball und Wirbel drehen sich)
  const rot = kind === 'dart' ? dir : kind === 'saw' ? time * 4 : kind === 'spike' ? Math.sin(time * 2) * 0.25 : 0;
  if (drawSprite(ctx, kind, x, y, r * 2.75, { rot })) return;
  (VILLAIN_SHAPES[kind] ?? VILLAIN_SHAPES.spike)(ctx, x, y, r, time, look, dir);
}

let mascotHat = null;
/** Legt fest, welche Kopfbedeckung der Trainer trägt (id eines Sammelstücks oder null). */
export function setMascotHat(id) {
  mascotHat = id;
}

/**
 * Zeichnet eine Kopfbedeckung. Der Ursprung ist die Kopfmitte des Trainers, der Scheitel liegt bei y = -50.
 */
export function drawHat(ctx, id, time = 0) {
  const INK = '#141a33';
  const edge = (w = 5) => { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };
  const paint = (color, w = 5) => { ctx.fillStyle = color; ctx.fill(); edge(w); };
  ctx.save();
  if (id === 'hat_cap') {
    ctx.beginPath(); ctx.moveTo(-42, -30); ctx.bezierCurveTo(-42, -74, 42, -74, 42, -30); ctx.closePath(); paint('#1e7fe0');
    ctx.beginPath(); ctx.moveTo(20, -32); ctx.quadraticCurveTo(62, -34, 70, -22); ctx.quadraticCurveTo(44, -24, 20, -24); ctx.closePath(); paint('#16407f');
    ctx.beginPath(); ctx.arc(0, -64, 4.5, 0, Math.PI * 2); paint('#ffffff', 3);
  } else if (id === 'hat_beanie') {
    ctx.beginPath(); ctx.moveTo(-43, -26); ctx.bezierCurveTo(-44, -80, 44, -80, 43, -26); ctx.closePath(); paint('#ffffff');
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#1e7fe0'; ctx.fillRect(-50, -56, 100, 11);
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(-46, -36, 92, 15, 7); paint('#1e7fe0');
    ctx.beginPath(); ctx.arc(0, -76 + Math.sin(time * 5) * 1.5, 10, 0, Math.PI * 2); paint('#1e7fe0', 4);
  } else if (id === 'hat_party') {
    ctx.beginPath(); ctx.moveTo(-26, -34); ctx.lineTo(4, -100); ctx.lineTo(30, -36); ctx.closePath(); paint('#ffd23f');
    ctx.save(); ctx.clip();
    ctx.strokeStyle = '#1e7fe0'; ctx.lineWidth = 7;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-40, -44 - i * 18); ctx.lineTo(40, -32 - i * 18); ctx.stroke(); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(4, -100, 8, 0, Math.PI * 2); paint('#ffffff', 4);
  } else if (id === 'hat_wizard') {
    ctx.beginPath(); ctx.moveTo(-34, -34); ctx.quadraticCurveTo(-8, -70, 18, -108); ctx.quadraticCurveTo(18, -66, 36, -34); ctx.closePath(); paint('#2a2f8f');
    ctx.beginPath(); ctx.ellipse(0, -33, 54, 10, 0, 0, Math.PI * 2); paint('#2a2f8f');
    ctx.fillStyle = '#ffe36a';
    for (const [sx, sy, sr] of [[-6, -56, 5], [12, -78, 4], [14, -48, 3.5]]) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? sr * 0.45 : sr; ctx.lineTo(sx + Math.cos(an) * rr, sy + Math.sin(an) * rr); }
      ctx.fill();
    }
  } else if (id === 'hat_tophat') {
    ctx.beginPath(); ctx.roundRect(-30, -96, 60, 62, 5); paint('#1b1f33');
    ctx.fillStyle = '#1e7fe0'; ctx.fillRect(-28, -52, 56, 11);
    ctx.beginPath(); ctx.ellipse(0, -34, 52, 9, 0, 0, Math.PI * 2); paint('#1b1f33');
  }
  ctx.restore();
}

/**
 * Der Trainer, das Maskottchen: eine Comic-Figur mit grauen Haaren, Brille und weißer
 * Vereins-Trainingsjacke. Er atmet, blinzelt, schaut dem Ball nach und winkt ab und zu.
 * mood: 'happy' = lächelt und winkt, 'cheer' = springt mit hochgerissenen Armen, 'sad' = lässt den Kopf hängen.
 * (x, y) ist die Mitte der Figur, r ihre halbe Höhe.
 */
/** Die Trainer-Figur, immer in ihren Originalfarben (auch im weißen Modus). */
export function mascot(...args) {
  return pauseLight(() => drawMascot(...args));
}

function drawMascot(ctx, x, y, r, mood = 'happy', time = 0, look = null) {
  const INK = '#141a33', SKIN = '#f4b892', SKIN_DARK = '#e39b76', HAIR = '#cfd4dc', HAIR_DARK = '#9aa2ae';
  const JACKET = '#f7f9fd', JACKET_SHADE = '#dbe3f1', NAVY = '#1f2f6e', SHIRT = '#a8cdf0';
  const cheer = mood === 'cheer', sad = mood === 'sad';
  const jump = cheer ? Math.abs(Math.sin(time * 6)) : 0;                 // 0..1 in der Luft
  const breathe = Math.sin(time * 2.4);
  const lift = jump * r * 0.34;
  const wave = !cheer && !sad && time % 6 < 1.6 ? Math.sin(time * 14) : null; // winkt alle sechs Sekunden kurz
  const blink = (time + 0.3) % 3.7 < 0.13;

  // Schatten am Boden (wird im Sprung kleiner)
  ctx.beginPath();
  ctx.ellipse(x, y + r * 1.02, r * (0.62 - jump * 0.2), r * 0.11, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fill();

  ctx.save();
  ctx.translate(x, y + r * 0.94 - lift);
  ctx.scale(r / 100, r / 100);       // ab hier: Figur 200 hoch, Füße bei y = 0
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const outline = (w = 6) => { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.stroke(); };
  const fill = (color, w = 6) => { ctx.fillStyle = color; ctx.fill(); if (w) outline(w); };

  // --- Beine (dunkelblaue Hose) und weiße Schuhe ---
  for (const side of [-1, 1]) {
    const kick = cheer ? side * 10 * jump : 0;
    ctx.beginPath();
    ctx.moveTo(side * 17, -52);
    ctx.lineTo(side * 19 + kick, -12);
    ctx.lineWidth = 27; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 17; ctx.strokeStyle = NAVY; ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(side * 25 + kick, -6, 21, 11, 0, 0, Math.PI * 2);
    fill('#ffffff', 5.5);
  }

  const top = -116 + breathe * 1.2 + (sad ? 4 : 0);   // Schulterhöhe
  // Arm: Ärmel der Jacke mit blauem Streifen, hautfarbene Hand
  const arm = (side, hx, hy) => {
    const sx = side * 40, sy = top + 10;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + hx) / 2 + side * 12, (sy + hy) / 2, hx, hy);
    ctx.lineWidth = 27; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 17; ctx.strokeStyle = JACKET; ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = NAVY; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, 10.5, 0, Math.PI * 2);
    fill(SKIN, 5);
  };
  // linker Arm (hinter dem Körper gezeichnet, wenn er hängt)
  if (cheer) arm(-1, -72, top - 54 + Math.sin(time * 12) * 4);
  else arm(-1, -52, top + (sad ? 58 : 52));

  // --- Jacke ---
  ctx.beginPath();
  ctx.moveTo(-40, top + 4);
  ctx.quadraticCurveTo(0, top - 12, 40, top + 4);
  ctx.quadraticCurveTo(52, top + 40, 46, -46);
  ctx.quadraticCurveTo(0, -38, -46, -46);
  ctx.quadraticCurveTo(-52, top + 40, -40, top + 4);
  ctx.closePath();
  fill(JACKET);
  ctx.save();
  ctx.clip();
  // Schatten rechts und blaue Schulterstreifen
  ctx.fillStyle = JACKET_SHADE;
  ctx.beginPath(); ctx.ellipse(54, -70, 26, 60, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = NAVY; ctx.lineWidth = 4.5;
  for (const side of [-1, 1]) {
    for (const k of [0, 8]) {
      ctx.beginPath(); ctx.moveTo(side * (16 + k), top - 6); ctx.lineTo(side * (44 + k), top + 12); ctx.stroke();
    }
  }
  ctx.restore();
  // hellblaues Hemd im offenen Kragen
  ctx.beginPath();
  ctx.moveTo(-13, top - 2); ctx.lineTo(0, top + 30); ctx.lineTo(13, top - 2); ctx.closePath();
  fill(SHIRT, 4.5);
  // Reißverschluss und Kragen der Jacke
  ctx.beginPath(); ctx.moveTo(0, top + 30); ctx.lineTo(0, -44);
  ctx.lineWidth = 3; ctx.strokeStyle = HAIR_DARK; ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 22, top - 6); ctx.lineTo(side * 2, top + 30); ctx.lineTo(side * 20, top + 20); ctx.closePath();
    fill(JACKET, 4.5);
  }
  // Vereinswappen auf der Brust
  ctx.save();
  ctx.translate(24, top + 46);
  ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, Math.PI * 2); fill('#1e7fe0', 3.5);
  ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 6.5, Math.PI * 0.75, Math.PI * 1.75); ctx.closePath(); ctx.fillStyle = '#8fb8ee'; ctx.fill();
  ctx.restore();

  // --- Kopf ---
  const headY = top - 40 + (sad ? 5 : 0) + (cheer ? -2 : 0);
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(sad ? 0.08 : wave !== null ? wave * 0.03 : Math.sin(time * 1.3) * 0.025);
  // Ohren
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 43, 4, 8, 11, 0, 0, Math.PI * 2); fill(SKIN, 5);
  }
  // Graue Haare an den Seiten und hinten
  ctx.beginPath();
  ctx.moveTo(-45, 4);
  ctx.bezierCurveTo(-54, -34, -30, -56, 0, -54);
  ctx.bezierCurveTo(30, -56, 54, -34, 45, 4);
  ctx.bezierCurveTo(40, -18, 26, -30, 0, -30);
  ctx.bezierCurveTo(-26, -30, -40, -18, -45, 4);
  ctx.closePath();
  fill(HAIR, 5.5);
  // Gesicht
  ctx.beginPath();
  ctx.moveTo(-40, -8);
  ctx.bezierCurveTo(-40, -48, 40, -48, 40, -8);
  ctx.bezierCurveTo(42, 22, 24, 44, 0, 44);
  ctx.bezierCurveTo(-24, 44, -42, 22, -40, -8);
  ctx.closePath();
  fill(SKIN);
  // Hohe Stirn mit lichtem grauem Haar oben, dazu zwei Stirnfalten
  ctx.beginPath();
  ctx.moveTo(-22, -39);
  ctx.bezierCurveTo(-10, -47, 12, -47, 24, -38);
  ctx.bezierCurveTo(10, -41, -8, -41, -22, -39);
  ctx.closePath();
  fill(HAIR, 3.5);
  ctx.lineWidth = 2.5; ctx.strokeStyle = SKIN_DARK;
  ctx.beginPath(); ctx.moveTo(-14, -30); ctx.quadraticCurveTo(0, -33, 14, -30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -24); ctx.quadraticCurveTo(0, -26, 10, -24); ctx.stroke();
  // Bäckchen
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 25, 15, 9, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232,110,90,0.4)'; ctx.fill();
  }
  // Augen hinter der Brille
  const lx = look ? Math.max(-1, Math.min(1, (look.x - x) / (r * 4))) : 0;
  const ly = look ? Math.max(-1, Math.min(1, (look.y - (y - lift)) / (r * 4))) : sad ? 0.8 : 0;
  for (const side of [-1, 1]) {
    const ex = side * 18, ey = -1;
    if (blink || (cheer && jump > 0.5)) {
      ctx.beginPath(); ctx.arc(ex, ey + 4, 8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(ex, ey, 9, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + lx * 3.5, ey + ly * 2.5, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#4a3222'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + lx * 3.5 - 1.6, ey + ly * 2.5 - 1.8, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();
    }
    // Augenbrauen (grau, kräftig)
    const tilt = sad ? side * 5 : cheer ? -side * 2 : -side * 1.5;
    ctx.beginPath();
    ctx.moveTo(ex - 11, -18 - tilt - (cheer ? 3 : 0)); ctx.lineTo(ex + 11, -18 + tilt - (cheer ? 3 : 0));
    ctx.lineWidth = 5; ctx.strokeStyle = '#6d7480'; ctx.stroke();
  }
  // Brille: zwei eckige Gläser mit Steg und Bügeln
  ctx.lineWidth = 5; ctx.strokeStyle = INK;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.roundRect(side * 18 - 14.5, -12, 29, 21, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 32.5, -5); ctx.lineTo(side * 42, -3); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-3.5, -4); ctx.lineTo(3.5, -4); ctx.stroke();
  // Nase
  ctx.beginPath(); ctx.moveTo(-3, 6); ctx.quadraticCurveTo(-9, 18, 2, 19);
  ctx.lineWidth = 4; ctx.strokeStyle = SKIN_DARK; ctx.stroke();
  // Mund
  ctx.beginPath();
  if (cheer) {
    ctx.moveTo(-15, 25); ctx.quadraticCurveTo(0, 46, 15, 25); ctx.closePath();
    fill('#7a2a2a', 4.5);
    ctx.beginPath(); ctx.moveTo(-11, 27); ctx.lineTo(11, 27);
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  } else if (sad) {
    ctx.arc(0, 38, 11, Math.PI * 1.2, Math.PI * 1.8);
    ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke();
  } else {
    // breites Lächeln mit Zähnen
    ctx.moveTo(-15, 25); ctx.quadraticCurveTo(0, 30, 15, 25); ctx.quadraticCurveTo(0, 41, -15, 25); ctx.closePath();
    fill('#ffffff', 4);
  }
  if (mascotHat) drawHat(ctx, mascotHat, time);
  ctx.restore();

  // --- rechter Arm: winkt, jubelt oder hängt ---
  if (cheer) arm(1, 72, top - 54 - Math.sin(time * 12) * 4);
  else if (wave !== null) arm(1, 70 + wave * 8, top - 32);
  else arm(1, 52, top + (sad ? 58 : 52));

  ctx.restore();

  // Funkeln beim Jubeln
  if (cheer) {
    for (let i = 0; i < 3; i++) {
      const a = time * 3 + i * 2.1, d = r * (1.15 + 0.15 * Math.sin(time * 5 + i));
      const sx = x + Math.cos(a) * d, sy = y - r * 0.3 - lift * 0.5 + Math.sin(a) * d * 0.6, k = r * 0.1;
      ctx.beginPath();
      ctx.moveTo(sx - k, sy); ctx.lineTo(sx + k, sy); ctx.moveTo(sx, sy - k); ctx.lineTo(sx, sy + k);
      ctx.lineWidth = Math.max(1.5, r * 0.04); ctx.lineCap = 'round'; ctx.strokeStyle = '#fff3a0'; ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Motive für die Spielfiguren (Einstellungen → Aussehen → Figuren). Jedes Motiv zeichnet drei Dinge:
// orb = das Ziel (sonst eine Kugel), creature = das freundliche Wesen, collectible = das Sammelstück.
// Die Farbe kommt immer vom Spiel und hält Abstand zur Ballfarbe – darum sind Kürbisse und
// Christbaumkugeln hier auch mal pink oder türkis.

function asWorld(world, fn) {
  const saved = theme.world;
  theme.world = world;
  try { return fn(); } finally { theme.world = saved; }
}
const ink = (ctx, r, w = 0.06) => { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, r * w); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; };
const disc = (ctx, x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); };
const wob = (x, speed = 400) => Math.sin(performance.now() / speed + x * 0.01);

/** Weltraum: Planet mit Ring. */
function planet(ctx, x, y, r, color, look) {
  disc(ctx, x, y, r * 0.86, color);
  disc(ctx, x - r * 0.3, y - r * 0.28, r * 0.2, tone(color, 76));
  disc(ctx, x + r * 0.28, y + r * 0.3, r * 0.13, tone(color, 34));
  ink(ctx, r, 0.09);
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.36, -0.35 + wob(x, 900) * 0.08, 0.15, Math.PI - 0.15); ctx.stroke();
  if (look) eyes(ctx, x, y - r * 0.05, r * 0.7, look.x, look.y);
}
/** Dschungel: Frucht mit Blatt. */
function fruit(ctx, x, y, r, color, look) {
  disc(ctx, x, y + r * 0.06, r * 0.9, color);
  disc(ctx, x - r * 0.3, y - r * 0.26, r * 0.22, tone(color, 78));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(x + r * 0.3, y - r * 0.92, r * 0.4, r * 0.17, -0.6 + wob(x) * 0.15, 0, Math.PI * 2); ctx.fill();
  ink(ctx, r, 0.08); ctx.beginPath(); ctx.moveTo(x, y - r * 0.8); ctx.lineTo(x + r * 0.05, y - r * 1.05); ctx.stroke();
  if (look) eyes(ctx, x, y + r * 0.05, r * 0.75, look.x, look.y);
}
/** Monster: zotteliges Einauge mit Hörnern und Zähnen. */
function monster(ctx, x, y, r, color, look) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, rr = r * (i % 2 ? 0.82 : 0.98) + wob(x + i * 40, 260) * r * 0.02; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * r * 0.42, y - r * 0.74); ctx.lineTo(x + s * r * 0.72, y - r * 1.22); ctx.lineTo(x + s * r * 0.74, y - r * 0.6); ctx.closePath(); ctx.fill(); }
  disc(ctx, x, y - r * 0.18, r * 0.36, '#ffffff');
  const dx = look ? Math.max(-1, Math.min(1, (look.x - x) / 300)) : 0, dy = look ? Math.max(-1, Math.min(1, (look.y - y) / 300)) : 0;
  disc(ctx, x + dx * r * 0.14, y - r * 0.18 + dy * r * 0.14, r * 0.17, '#141a33');
  // Mund mit zwei Zähnen
  ctx.fillStyle = '#141a33'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.42, r * 0.42, r * 0.2, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - r * 0.24, y + r * 0.42, r * 0.14, r * 0.13); ctx.fillRect(x + r * 0.1, y + r * 0.42, r * 0.14, r * 0.13);
}
/** Monster-Sammelstück: Glibber-Tropfen. */
function slime(ctx, x, y, r, color) {
  const s = 1 + wob(x, 300) * 0.06;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - r * 1.05 * s); ctx.bezierCurveTo(x + r * 1.1, y - r * 0.1, x + r * 0.8, y + r * 0.9, x, y + r * 0.9); ctx.bezierCurveTo(x - r * 0.8, y + r * 0.9, x - r * 1.1, y - r * 0.1, x, y - r * 1.05 * s); ctx.fill();
  disc(ctx, x - r * 0.25, y + r * 0.1, r * 0.16, '#ffffff');
}
/** Halloween: Kürbis mit Gesicht. */
function pumpkin(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  for (const o of [-0.5, 0.5, 0]) { ctx.beginPath(); ctx.ellipse(x + o * r, y + r * 0.08, r * (o ? 0.52 : 0.62), r * 0.82, 0, 0, Math.PI * 2); ctx.fill(); }
  ink(ctx, r, 0.05); ctx.strokeStyle = tone(color, 34);
  for (const o of [-0.34, 0.34]) { ctx.beginPath(); ctx.ellipse(x + o * r, y + r * 0.08, r * 0.3, r * 0.8, 0, -1.2, 1.2, o < 0); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - r * 0.08, y - r * 1.0, r * 0.16, r * 0.26);
  // Gesicht: zwei Dreiecke und ein Zackenmund
  ctx.fillStyle = '#141a33';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * r * 0.5, y - r * 0.02); ctx.lineTo(x + s * r * 0.16, y - r * 0.02); ctx.lineTo(x + s * r * 0.33, y - r * 0.36); ctx.closePath(); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(x - r * 0.48, y + r * 0.3);
  for (let i = 0; i <= 6; i++) ctx.lineTo(x - r * 0.48 + (i / 6) * r * 0.96, y + r * (i % 2 ? 0.52 : 0.3) + (i > 0 && i < 6 ? r * 0.06 : 0));
  ctx.lineTo(x + r * 0.3, y + r * 0.62); ctx.lineTo(x - r * 0.3, y + r * 0.62); ctx.closePath(); ctx.fill();
}
/** Halloween: Gespenst, das auf und ab schwebt. */
function ghost(ctx, x, y, r, color, look) {
  const yy = y + wob(x, 350) * r * 0.08;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, yy - r * 0.15, r * 0.78, Math.PI, 0);
  ctx.lineTo(x + r * 0.78, yy + r * 0.85);
  for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(x + r * (0.78 - 0.195 - i * 0.39), yy + r * (i % 2 ? 0.95 : 0.6), x + r * (0.78 - 0.39 * (i + 1)), yy + r * 0.85);
  ctx.closePath(); ctx.fill();
  ink(ctx, r, 0.07); ctx.strokeStyle = color; ctx.stroke();
  eyes(ctx, x, yy - r * 0.1, r * 0.7, look?.x ?? x, look?.y ?? y);
}
/** Halloween-Sammelstück: Bonbon. */
function candy(ctx, x, y, r, color, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(rot) * 0.5);
  ctx.fillStyle = '#ffffff';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.5, 0); ctx.lineTo(s * r * 1.15, -r * 0.48); ctx.lineTo(s * r * 1.15, r * 0.48); ctx.closePath(); ctx.fill(); }
  disc(ctx, 0, 0, r * 0.62, color);
  ink(ctx, r, 0.1); ctx.beginPath(); ctx.arc(0, 0, r * 0.3, -0.6, 2.2); ctx.stroke();
  ctx.restore();
}
/** Weihnachten: Christbaumkugel mit Aufhänger und Streifen. */
function bauble(ctx, x, y, r, color, look) {
  const swing = wob(x, 500) * 0.08;
  ctx.save(); ctx.translate(x, y - r); ctx.rotate(swing); ctx.translate(0, r);
  disc(ctx, 0, r * 0.06, r * 0.88, color);
  disc(ctx, -r * 0.3, -r * 0.22, r * 0.2, tone(color, 80));
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.2, -r * 0.98, r * 0.4, r * 0.2);
  ink(ctx, r, 0.07); ctx.beginPath(); ctx.arc(0, -r * 1.08, r * 0.12, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.8, r * 0.28); ctx.quadraticCurveTo(0, r * 0.62, r * 0.8, r * 0.28); ctx.stroke();
  ctx.restore();
  if (look) eyes(ctx, x, y - r * 0.05, r * 0.7, look.x, look.y);
}
/** Weihnachten: Schneemann mit Hut. */
function snowman(ctx, x, y, r, color, look) {
  disc(ctx, x, y + r * 0.42, r * 0.62, '#ffffff');
  disc(ctx, x, y - r * 0.32, r * 0.44, '#ffffff');
  ctx.fillStyle = color; ctx.fillRect(x - r * 0.46, y - r * 0.74, r * 0.92, r * 0.1); ctx.fillRect(x - r * 0.28, y - r * 1.18, r * 0.56, r * 0.46);
  ctx.fillRect(x - r * 0.46, y + r * 0.02, r * 0.92, r * 0.14);
  eyes(ctx, x, y - r * 0.34, r * 0.42, look?.x ?? x, look?.y ?? y);
  disc(ctx, x, y + r * 0.34, r * 0.06, '#141a33'); disc(ctx, x, y + r * 0.58, r * 0.06, '#141a33');
}
/** Weihnachten-Sammelstück: Geschenk mit Schleife. */
function gift(ctx, x, y, r, color, rot = 0) {
  const s = 1 + Math.sin(rot * 2) * 0.05;
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - r * 0.8 * s, y - r * 0.5, r * 1.6 * s, r * 1.3, r * 0.12); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - r * 0.12, y - r * 0.5, r * 0.24, r * 1.3); ctx.fillRect(x - r * 0.8 * s, y - r * 0.02, r * 1.6 * s, r * 0.22);
  ink(ctx, r, 0.1);
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + d * r * 0.3, y - r * 0.72, r * 0.3, r * 0.2, d * 0.4, 0, Math.PI * 2); ctx.stroke(); }
}

/** Alle Motive: Name für die Einstellungen und die drei Zeichner (world = Wesen einer vorhandenen Themenwelt). */
export const MOTIFS = {
  garden: { name: 'Garten – Blumen und Schmetterlinge', orb: flower, creature: (ctx, x, y, r, c, look) => butterfly(ctx, x, y, r * 1.15, c, look), collectible: (ctx, x, y, r, c) => butterfly(ctx, x, y, r * 1.2, c) },
  space: { name: 'Weltraum – Planeten und Außerirdische', orb: planet, world: 'space' },
  jungle: { name: 'Dschungel – Früchte und Glühkäfer', orb: fruit, world: 'jungle' },
  monster: { name: 'Monster – Einaugen und Glibber', orb: monster, creature: (ctx, x, y, r, c, look) => monster(ctx, x, y, r, c, look), collectible: slime },
  halloween: { name: 'Halloween – Kürbisse, Gespenster, Bonbons', orb: pumpkin, creature: ghost, collectible: candy },
  xmas: { name: 'Weihnachten – Kugeln, Schneemänner, Geschenke', orb: bauble, creature: snowman, collectible: gift },
};
/** Sucht ein zufälliges Motiv aus (für die Einstellung „Zufall“), möglichst nicht das letzte. */
export function randomMotif(not = null) {
  const ids = Object.keys(MOTIFS).filter((id) => id !== not);
  return ids[Math.floor(Math.random() * ids.length)];
}

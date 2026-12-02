// Gezeichnete Spielfiguren (assets/sprites/<id>.webp, siehe tools/sprites.js). Die Spiele fragen
// drawSprite(); solange ein Bild noch lädt oder fehlt, liefert es false, und das Spiel zeichnet seine
// Figur wie bisher selbst. NEUTRAL-Figuren (weiß/grau) werden mit tint eingefärbt – die Farbe läuft
// vorher durch den Farbschutz, damit nichts die Ballfarbe annimmt.
import { guardColor } from './colorguard.js';

const DIR = 'assets/sprites/';
export const SPRITES = ['spike', 'brute', 'blob', 'dart', 'crawler', 'saw', 'keeper', 'defender', 'star', 'gem', 'coin', 'shield',
  'snowflake', 'clock', 'boost', 'orb', 'orb-split', 'brick', 'brick-hard', 'brick-star', 'ball', 'fireball', 'paddle', 'rock',
  'wood', 'ice', 'brickwall', 'fire', 'chunk-rock', 'chunk-wood', 'chunk-ice', 'chunk-brick', 'cone', 'post', 'post-gold',
  'cloud', 'bullseye', 'rocket', 'comet'];

const images = new Map();   // id → Image
const tinted = new Map();   // id|Farbe → Leinwand

function img(id) {
  if (typeof Image === 'undefined') return null;
  let im = images.get(id);
  if (!im) {
    im = new Image();
    im.src = `${DIR}${id}.webp`;
    images.set(id, im);
  }
  return im.complete && im.naturalWidth ? im : null;
}

/** Alle Figuren schon einmal laden (beim Start), damit sie im Spiel sofort da sind. */
export function preloadSprites() { SPRITES.forEach(img); }

/** Eingefärbte Fassung (Multiplizieren: Schattierung bleibt, Weiß nimmt die Farbe an). */
function tintedImage(id, color) {
  const im = img(id);
  if (!im) return null;
  const c = guardColor(color);
  const key = `${id}|${c}`;
  let cv = tinted.get(key);
  if (!cv) {
    cv = Object.assign(document.createElement('canvas'), { width: im.naturalWidth, height: im.naturalHeight });
    const g = cv.getContext('2d');
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = c;
    g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(im, 0, 0);
    if (tinted.size > 300) tinted.clear();
    tinted.set(key, cv);
  }
  return cv;
}

/**
 * Zeichnet eine Figur mittig bei (x, y). size = Kantenlänge des Bilds (die Figur selbst füllt etwa
 * 70 % davon). opts: rot (Bogenmaß), tint (Farbe für NEUTRAL-Figuren), alpha, w/h für gestreckte
 * Figuren (z. B. Klötze), flip. Liefert false, wenn das Bild (noch) nicht da ist.
 */
export function drawSprite(ctx, id, x, y, size, opts = {}) {
  const source = opts.tint ? tintedImage(id, opts.tint) : img(id);
  if (!source) return false;
  const w = opts.w ?? size, h = opts.h ?? size;
  ctx.save();
  ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
  ctx.drawImage(source, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

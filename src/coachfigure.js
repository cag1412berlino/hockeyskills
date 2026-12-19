// Der Trainer als gemalte Figur (Bilder in assets/coach): steht am Feldrand, atmet, blinzelt, bewegt beim
// Sprechen den Mund und zeigt Gesten. Was er sagt, steht in coach.js; hier geht es nur ums Bild.
//
// Aufbau der Bilder: Jede Pose ist ein ganzes Bild (alle gleich groß). Für Mund und Augen liegen nur
// kleine Ausschnitte bei, die über die neutrale Pose geblendet werden – so springt die Figur beim
// Sprechen nicht. Solange die Bilder noch laden, zeichnet die App das gezeichnete Maskottchen.
//
// Farbschutz: Bilder laufen nicht durch guardColor. Deshalb werden kräftige Farbtöne in der Nähe der
// Ballfarbe hier Pixel für Pixel entsättigt (Haut wird bei orangem Ball blass statt grün). Farben mit
// höchstens 18 % Sättigung gelten im Farbschutz als sicher, genau dorthin wird gedämpft.
import { safeHue, ballKey } from './themes.js';
import { mascot } from './characters.js';

export const POSES = ['neutral', 'jubel', 'daumen', 'klatschen', 'zeigt', 'nachdenklich'];
const DIR = 'assets/coach/';
// Lage der Ausschnitte im Gesamtbild (Anteile von Breite und Höhe)
const PARTS = {
  mund1: { x: 0.40737, y: 0.26667, w: 0.18415, h: 0.10833 },
  mund2: { x: 0.40737, y: 0.26667, w: 0.18415, h: 0.10833 },
  augen: { x: 0.41853, y: 0.19583, w: 0.18415, h: 0.04375 },
};
const MOUTH = [1, 2, 1, 0, 2, 1, 2, 0, 1, 0, 2, 1, 1, 2, 0]; // Abfolge beim Sprechen: zu, halb, weit
const SAFE_S = 0.18;

/** Rechnet RGB (0 bis 255) in HSL um: h in Grad, s und l von 0 bis 1. */
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

/**
 * Farbschutz für Bildpunkte (RGBA-Feld, wird verändert): Kräftige Farben, deren Farbton zu nah an der
 * Ballfarbe liegt (hueSafe schiebt ihn), werden auf 18 % Sättigung gedämpft. Hauttöne bleiben natürlich:
 * Sie sind viel blasser als ein Ball, und der Trainer steht nur am Rand. Liefert die Zahl der Änderungen.
 */
export const isSkin = (h, s, l) => h >= 5 && h <= 45 && s <= 0.9 && l >= 0.3 && l <= 0.92 && !(s > 0.75 && l < 0.55);

/**
 * Strengere Hautregel für gemalte Bilder (Malen): Nur echte, rötliche Hauttöne bleiben. Sand, Holz,
 * Fell und Mauern in Beige sehen projiziert für die Kamera sonst wie ein gelber Ball aus.
 */
export const isPictureSkin = (h, s, l) => h >= 8 && h <= 28 && s <= 0.75 && l >= 0.45 && l <= 0.9;

export function guardPixels(data, hueSafe = safeHue, skin = isSkin) {
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    if (s <= SAFE_S || l <= 0.08 || l >= 0.95 || hueSafe(h) === h || skin(h, s, l)) continue;
    const [r, g, b] = hslToRgb(h, SAFE_S, l);
    data[i] = r; data[i + 1] = g; data[i + 2] = b;
    n++;
  }
  return n;
}

/**
 * Kontrast-Version: Robin ganz ohne Farbe, in Graustufen mit kräftigerem Kontrast. Auf dem Beamer
 * (vor allem auf grünem Kunstrasen) sehen Hautton und Haare für die Kamera sonst wie ein gelber Ball aus.
 * Grau, Weiß und Schwarz haben keinen Farbton – die Ballerkennung kann sie nicht verwechseln.
 */
export function contrastPixels(data, gain = 1.25) {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    const v = Math.max(0, Math.min(255, Math.round((y - 128) * gain + 128)));
    data[i] = data[i + 1] = data[i + 2] = v;
  }
}

/** Wie lange der Mund bei einem Satz in Bewegung bleibt (Sekunden). */
// kurz: Der Mund bewegt sich höchstens gut zwei Sekunden, dann ist der Trainer wieder ruhig
export const talkTime = (str) => Math.max(0.9, Math.min(2.2, 0.35 + String(str ?? '').length * 0.062));

export class CoachFigure {
  constructor() {
    this.images = null;  // Name → Image, lädt beim ersten Zeichnen
    this.safe = {};      // Name → { key, canvas }: Bild mit Farbschutz für die aktuelle Ballfarbe
    this.pose = 'neutral';
    this.gesture = null; // { pose, until }: Geste, danach wieder neutral
    this.talkUntil = 0;
    this.popAt = -9;     // Zeitpunkt des letzten Posenwechsels (kleiner Hüpfer)
    this.enterAt = -9;   // Zeitpunkt des Hereinkommens
    this.lastDraw = -9;
    this.nextBlink = 2;
    this.blinkUntil = 0;
    this.said = null;
    this.hidden = false;  // in den Einstellungen ausschaltbar: dann zeichnet die Figur nichts
    this.contrast = false; // Kontrast-Version (Graustufen), in den Einstellungen wählbar
  }

  now() { return (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000; }

  load() {
    if (this.images || typeof Image === 'undefined') return;
    this.images = {};
    for (const n of [...POSES, 'mund1', 'mund2', 'augen']) {
      const img = new Image();
      img.decoding = 'async';
      img.src = `${DIR}${n}.webp`;
      this.images[n] = img;
    }
  }

  /** Sind alle Bilder da? */
  get ready() {
    this.load();
    return !!this.images && Object.values(this.images).every((i) => i.complete && i.naturalWidth > 0);
  }

  /** Bild mit Farbschutz; wird nur neu berechnet, wenn sich die Ballfarbe ändert. */
  sprite(name) {
    const key = `${ballKey()}:${this.contrast ? 'k' : 'f'}`;
    const hit = this.safe[name];
    if (hit && hit.key === key) return hit.canvas;
    const img = this.images[name];
    const c = hit?.canvas ?? document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0);
    try {
      const px = x.getImageData(0, 0, c.width, c.height);
      if (this.contrast) { contrastPixels(px.data); x.putImageData(px, 0, 0); } else if (guardPixels(px.data)) x.putImageData(px, 0, 0);
    } catch {
      // Bild nicht lesbar (z. B. als Datei geöffnet): dann ohne Farbschutz
    }
    this.safe[name] = { key, canvas: c };
    return c;
  }

  /**
   * Nach einer Pause (neuer Bildschirm, neuer Zuruf) kommt er neu herein: von unten, mit neutraler Pose,
   * und der aktuelle Satz wird noch einmal gesprochen.
   */
  wake() {
    const t = this.now();
    if (t - this.lastDraw > 0.6) {
      this.enterAt = t;
      this.said = null;
      if (this.gesture && !Number.isFinite(this.gesture.until)) { this.gesture = null; this.setPose('neutral'); }
    }
    this.lastDraw = t;
    return t;
  }

  setPose(p) {
    if (!POSES.includes(p) || p === this.pose) return;
    this.pose = p;
    this.popAt = this.now();
  }

  /**
   * Der Trainer sagt etwas. pose: Geste dazu; hold: so lange bleibt die Geste (Sekunden), danach spricht
   * er mit neutraler Pose weiter. hold = Infinity: Geste bleibt, bis etwas Neues kommt.
   */
  say(str, pose = 'neutral', hold = 1.3) {
    const t = this.wake();
    this.said = str;
    this.setPose(pose);
    this.gesture = pose === 'neutral' ? null : { until: t + hold };
    this.talkUntil = t + (pose === 'neutral' ? 0 : Math.min(hold, 9)) + talkTime(str);
  }

  /** Nur eine Geste, ohne zu sprechen. */
  react(pose, hold = 1.4) {
    const t = this.wake();
    this.setPose(pose);
    this.gesture = pose === 'neutral' ? null : { until: t + hold };
    this.talkUntil = 0;
  }

  /** Zeigt einen neuen Satz in der Sprechblase, ohne dass der Trainer dazu den Mund bewegt. */
  note(str) {
    this.wake();
    this.said = str;
  }

  /** Sagt str, aber nur wenn es etwas Neues ist (für Sätze, die in jedem Bild übergeben werden). */
  sayOnce(str, pose, hold) {
    this.wake();
    if (str !== this.said) this.say(str, pose, hold);
  }

  /**
   * Zeichnet die Figur mit der Unterkante bei bottom (meist der Feldrand) und der Mitte bei x.
   * height: Höhe des ganzen Bildes; crop: welcher Anteil von oben gezeigt wird (0.55 = nur Oberkörper).
   */
  /** Zeit weiterzählen: abgelaufene Geste beenden. Liefert die aktuelle Zeit. */
  update() {
    const t = this.wake();
    if (this.gesture && t > this.gesture.until) { this.gesture = null; this.setPose('neutral'); }
    return t;
  }

  draw(ctx, x, bottom, height, { crop = 1, alpha = 1 } = {}) {
    if (this.hidden) return; // Robin ausgeschaltet (z. B. wenn die Kamera ihn für den Ball hält)
    const t = this.update();
    if (!this.ready) {
      // Bilder laden noch: das gezeichnete Maskottchen springt ein
      const r = height * crop * 0.17;
      mascot(ctx, x, bottom - r * 1.1, r, this.pose === 'jubel' ? 'cheer' : 'happy', t, null);
      return;
    }

    const base = this.images.neutral;
    const iw = base.naturalWidth, ih = base.naturalHeight;
    const k = height / ih;
    const sh = ih * crop; // gezeigte Höhe im Bild
    const w = iw * k, h = sh * k;

    // Hereinkommen von unten, Hüpfer beim Posenwechsel, leichtes Atmen
    const e = Math.min(1, (t - this.enterAt) / 0.45);
    const enter = 1 - (1 - e) ** 3;
    const p = Math.min(1, (t - this.popAt) / 0.28);
    const pop = p < 1 ? 0.965 + 0.035 * Math.sin(p * Math.PI * 0.5) + 0.02 * Math.sin(p * Math.PI) : 1;
    const breathe = 1 + 0.008 * Math.sin(t * 1.9);

    ctx.save();
    ctx.globalAlpha *= alpha * Math.min(1, e * 2);
    ctx.beginPath();
    ctx.rect(x - w, bottom - h - height, w * 2, h + height); // nichts unter den Feldrand
    ctx.clip();
    ctx.translate(x, bottom + (1 - enter) * h * 0.9);
    ctx.scale(pop, pop * breathe);
    const left = -w / 2, top = -h;
    // Wo Robin gerade steht (Feld-Einheiten): Hält die Kamera etwas dort für den Ball, ist es Robin.
    this.rect = { x: x - w / 2, y: bottom - h, w, h, at: performance.now() / 1000 };
    ctx.drawImage(this.sprite(this.pose), 0, 0, iw, sh, left, top, w, h);

    if (this.pose === 'neutral') {
      let over = null;
      if (t < this.talkUntil) {
        const f = MOUTH[Math.floor(t / 0.095) % MOUTH.length];
        over = f ? `mund${f}` : null;
      }
      if (over) this.part(ctx, over, left, top, w, ih * k);
      // Blinzeln alle paar Sekunden, manchmal doppelt
      if (t > this.nextBlink) {
        this.blinkUntil = t + 0.11;
        this.nextBlink = t + (Math.random() < 0.2 ? 0.25 : 2.2 + Math.random() * 3.8);
      }
      if (t < this.blinkUntil) this.part(ctx, 'augen', left, top, w, ih * k);
    }
    ctx.restore();
  }

  part(ctx, name, left, top, w, fullH) {
    const q = PARTS[name];
    if (q.y * fullH > -top) return; // liegt außerhalb des gezeigten Ausschnitts
    ctx.drawImage(this.sprite(name), left + q.x * w, top + q.y * fullH, q.w * w, q.h * fullH);
  }
}

/** Die eine Figur für die ganze App (die Bilder laden nur einmal). */
export const coachFigure = new CoachFigure();

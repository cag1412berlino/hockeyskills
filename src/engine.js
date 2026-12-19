// Spiel-Engine: Zeichenschleife, Spielfeld-Koordinaten und Ballposition.
//
// Spiele rechnen in "Feld-Einheiten": Das Spielfeld ist immer 1000 hoch und
// field.w breit (1000 beim Quadrat, breiter bei voller Projektionsfläche).
import { theme, glow, noGlow, star, drawPings } from './ui.js';
import { THEMES, Floor, safeHue, LIGHT_WORLD, hueGap, ballKey } from './themes.js';
import { guardContext, setLight, pauseLight } from './colorguard.js';
import { paintGray } from './selfcheck.js';

/**
 * Ballgröße in Feld-Einheiten, großzügig für Treffer-Abfragen. Sie hängt davon ab, wie groß
 * das projizierte Feld wirklich ist: Auf einem 3-Meter-Feld ist der Ball im Verhältnis kleiner.
 */
export let BALL_RADIUS = 35;

/**
 * Farben eines freigeschalteten Ballschweifs (siehe quests.js). Jede Farbe hält Abstand zur
 * Ballfarbe, damit die Kamera den Schweif nicht mit dem Ball verwechselt.
 */
export function trailColors(look) {
  const hsl = (h, l = 62) => `hsl(${Math.round(safeHue(h))} 95% ${l}%)`;
  switch (look) {
    case 'rainbow': return [0, 40, 60, 130, 200, 270].map((h) => hsl(h));
    case 'fire': return [hsl(8), hsl(24), hsl(44, 66)];
    case 'ice': return [hsl(190, 78), hsl(205, 70), '#ffffff'];
    case 'stars': return ['#ffffff', hsl(225, 80)];
    case 'gold': return [hsl(46), hsl(38, 56), hsl(52, 76)];
    default: return ['hsl(200 100% 72%)'];
  }
}

/** Stellt die tatsächliche Kantenlänge des Felds in Metern ein (Höhe der Projektion). */
export function setFieldMeters(meters) {
  METERS = meters || 2;
  // Für die Größe von Ball, Zielen und Toren zählt das Feld mindestens wie ein 4-m-Feld (2,25 m hoch).
  // Auf kleineren Feldern würden sie sonst im Verhältnis zum Feld viel zu groß (Rückmeldung vom 2-m-Feld):
  // Dort sehen die Dinge jetzt genauso aus wie auf einem 4-m-Feld, nur alles etwas kleiner.
  const m = Math.max(SIZING_METERS, METERS);
  SHRINK = METERS / m;
  BALL_REAL = Math.round(70 / Math.max(1, METERS));
  BALL_RADIUS = Math.round(70 / m);
  theme.ballRadius = BALL_RADIUS;
  // Ziele, Tore und Zonen sind für ein Feld von 1,5 m Höhe gemacht. Auf größeren Feldern wären sie
  // in echt riesig – deshalb werden sie im Spiel kleiner, damit sie in Zentimetern etwa gleich bleiben.
  SIZE = Math.max(0.5, Math.min(1, 1.5 / m));
  // Gänge und Tore richten sich nach dem Ball
  FIT = Math.max(0.6, Math.min(1.2, 2 / m));
}
/** Kleinste Feldhöhe (m), mit der Größen berechnet werden: ein 16:9-Feld von 4 m Breite. */
export const SIZING_METERS = 2.25;
/** Auf kleinen Feldern: Faktor (< 1), um den in Zentimetern angegebene Zielgrößen kleiner werden. */
export let SHRINK = 1;
/** Ballgröße mit der echten Feldgröße (für die Kamera: so groß erscheint der Ball wirklich, großzügig). */
export let BALL_REAL = 35;
/** Feldhöhe in Metern (aus der Einrichtung). */
export let METERS = 2;
/** Größenfaktor für Gänge und Tore, durch die der Ball passen muss (0,89 bis 2,25 m Höhe, darüber kleiner). */
export let FIT = 1;
/** Größenfaktor für Ziele und Tore je nach Feldgröße (0,67 bis 2,25 m Höhe, darüber kleiner, z. B. 0,6 bei 2,5 m). */
export let SIZE = 1;

/** Zentimeter auf dem echten Boden in Feld-Einheiten (das Feld ist 1000 Einheiten und METERS Meter hoch). */
export const cm = (n) => (n * 10) / METERS;

/**
 * Vorhalt: schätzt, wo der Ball jetzt wirklich ist, obwohl das Kamerabild `seconds` alt ist.
 * Die Verschiebung ist begrenzt, damit ein Ausreißer in der Geschwindigkeit nichts verreißt.
 */
export function predict(pos, vel, seconds, limit = 150) {
  const dx = vel.x * seconds, dy = vel.y * seconds;
  const d = Math.hypot(dx, dy);
  const k = d > limit ? limit / d : 1;
  return { x: pos.x + dx * k, y: pos.y + dy * k };
}
// Qualitätsstufen: höchste Bildhöhe in Pixeln. Seit es kein Leuchten mehr gibt, ist das Zeichnen
// billig – deshalb beginnt die App mit feiner Auflösung (auch auf Retina-Bildschirmen und 4K-Beamern
// scharf). Ruckelt es, schaltet sie von selbst eine Stufe herunter.
const QUALITY = [
  { height: 1620, glow: 1 },
  { height: 1080, glow: 0.6 },
  { height: 720, glow: 0 },
];

export class Engine {
  constructor(canvas, config) {
    this.canvas = canvas;
    // desynchronized: Chrome zeigt das Bild ohne den Umweg über die Fensterzusammensetzung – spart ein
    // bis zwei Bildschirmbilder Verzögerung (wirkt vor allem im Vollbild). alpha: false spart zusätzlich Arbeit.
    this.ctx = canvas.getContext('2d', { desynchronized: true, alpha: false });
    // Farbschutz: nichts auf dem Feld bekommt die Farbe des Balls
    this.colors = guardContext(this.ctx);
    this.config = config;
    this.field = { x: 0, y: 0, scale: 1, w: 1000, h: 1000 };
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, visible: false };
    this.lostFor = Infinity;
    this.seen = { x: 0, y: 0, vx: 0, vy: 0 }; // Ball, wie ihn die Kamera zuletzt gesehen hat
    this.trail = [];            // letzte Ballpositionen für den Schweif
    this.scene = null;
    this.backdropColor = [0, 0.35, 0.7, 1].includes(config?.backdropColor) ? config.backdropColor : 1; // Farbigkeit des Vereinsbilds
    this.paused = false;        // true, solange die Einrichtung offen ist
    this.quality = 0;           // Stufe in QUALITY, steigt von selbst, wenn das Bild ruckelt
    this.pace = { since: 0, frames: 0, peak: 0, slow: 0, tick: 0 };
    this.override = null;       // eigene Zeichenfunktion (Kalibrierung)
    this.clickOverride = null;
    this.ballProvider = () => null; // liefert {x, y} in Projektions-Koordinaten 0..1 oder null
    this.onFrame = null;
    this.toast = null;
    this.lastTime = 0;
    this.time = 0;
    this.shakeAmt = 0;
    this.fade = 0;             // Überblendung beim Szenenwechsel
    this.world = 'space';      // Themenwelt, siehe theme
    this.bloom = 0.3;          // 0..1: wie farbig und lebendig der Hintergrund gerade ist
    this.bloomGoal = 0.3;
    this.floor = new Floor();  // Spuren, die der Ball am Boden hinterlässt
    this.trailLook = null;     // Schweif aus der Sammlung ('rainbow', 'fire', …) oder null
    this.trailStyle = 0;       // Ballschweif: 0 = schlicht, 1 = Funken, 2 = Sternchen (per Rang freigeschaltet)
    this.sparks = [];
    theme.world = this.world;
    // Schwebende Teilchen des Hintergrunds: Position 0..1, Größe, Helligkeit, Tempo, Flackern
    this.dots = Array.from({ length: 60 }, () => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2,
      a: 0.12 + Math.random() * 0.3, v: 4 + Math.random() * 14, tw: 1 + Math.random() * 3,
    }));

    window.addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', (e) => this.pointer(e));
    this.resize();
  }

  resize() {
    // Auflösung begrenzen: Leuchteffekte kosten sonst auf 4K-Beamern zu viel Rechenzeit.
    const q = QUALITY[this.quality];
    theme.glow = q.glow;
    const dpr = Math.min(window.devicePixelRatio || 1, q.height / window.innerHeight);
    const cw = (this.canvas.width = Math.round(window.innerWidth * dpr));
    const ch = (this.canvas.height = Math.round(window.innerHeight * dpr));
    // Bilder (Logo, Trainer, Hintergrund) in bester Güte skalieren, Linien mit runden Ecken;
    // die Einstellungen gehen beim Ändern der Größe verloren und werden deshalb hier gesetzt
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.lineJoin = 'round';
    const f = this.field;
    const full = this.config.fieldShape === 'full';
    const side = Math.min(cw, ch);
    f.pw = full ? cw : side; // Größe des Felds in Bildschirm-Pixeln
    f.ph = full ? ch : side;
    f.x = (cw - f.pw) / 2;
    f.y = (ch - f.ph) / 2;
    f.scale = f.ph / 1000;
    f.w = f.pw / f.scale;
    f.h = 1000;
    // Drehung, damit Schrift und Spiel zum Kind zeigen. Ein nicht quadratisches Feld
    // lässt sich nur auf den Kopf stellen, nicht um 90 Grad drehen.
    const rot = this.config.rotation || 0;
    f.rot = ((full ? Math.floor(rot / 180) * 180 : rot) * Math.PI) / 180;
    theme.px = f.scale;
    this.scene?.layout?.();
  }

  /** Ecken des Spielfelds in Projektions-Koordinaten (0..1), im Uhrzeigersinn ab oben links. */
  fieldCorners() {
    const { width: cw, height: ch } = this.canvas;
    const f = this.field;
    const x0 = f.x / cw, y0 = f.y / ch;
    const x1 = (f.x + f.pw) / cw, y1 = (f.y + f.ph) / ch;
    return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  }

  /** Rechnet Bildschirm-Pixel in Feld-Einheiten um (berücksichtigt die Drehung). */
  toField(px, py) {
    const f = this.field;
    const dx = px - (f.x + f.pw / 2), dy = py - (f.y + f.ph / 2);
    const c = Math.cos(-f.rot), s = Math.sin(-f.rot);
    return { x: (dx * c - dy * s) / f.scale + f.w / 2, y: (dx * s + dy * c) / f.scale + f.h / 2 };
  }

  /** Themenwelt: bestimmt Hintergrund, Bodenspuren und das Aussehen der Wesen. */
  get theme() { return this.world; }
  set theme(id) {
    if (id === this.world) return;
    this.world = id;
    theme.world = id;
    this.floor.marks = [];
  }

  /** Lässt den Hintergrund aufblühen (1) oder verblassen (0); der Übergang ist weich. */
  bloomTo(level) {
    this.bloomGoal = Math.max(0, Math.min(1, level));
  }

  setScene(scene) {
    if (this.scene && this.scene !== scene) this.scene.leave?.(); // z. B. Robins Video anhalten
    this.scene = scene;
    this.fade = 1;
    scene.layout?.();
  }

  showToast(msg, seconds = 4) {
    this.toast = { msg, until: performance.now() + seconds * 1000 };
  }

  /** Lässt das Bild kurz wackeln (z. B. bei einem Fehler). */
  shake(amount = 14) {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
  }

  pointer(e) {
    const r = this.canvas.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * this.canvas.width;
    const py = ((e.clientY - r.top) / r.height) * this.canvas.height;
    if (this.clickOverride) return this.clickOverride(px, py);
    if (this.override || this.paused) return;
    const p = this.toField(px, py);
    this.scene?.onClick?.(p.x, p.y);
  }

  updateBall(dt) {
    const b = this.ball;
    const f = this.field;
    const p = this.ballProvider();
    let x, y, ok = false;
    if (p) {
      ({ x, y } = this.toField(p.x * this.canvas.width, p.y * this.canvas.height));
      // Erkennungen weit außerhalb des Spielfelds sind kein Ball.
      ok = x > -100 && y > -100 && x < f.w + 100 && y < f.h + 100;
    }
    if (!ok) {
      this.lostFor += dt;
      // Kurze Aussetzer (Schläger verdeckt den Ball) überbrücken: Der Ball rollt gedämpft weiter.
      if (b.visible && this.lostFor <= 0.45) {
        const s = this.seen, k = Math.max(0, 1 - this.lostFor * 5);
        s.x += s.vx * dt * k;
        s.y += s.vy * dt * k;
        b.x = s.x; b.y = s.y;
      }
      if (this.lostFor > 0.45) { b.visible = false; b.vx = b.vy = 0; this.trail.length = 0; }
      return;
    }
    // s = geglättete Position aus dem Kamerabild, v = beruhigte Geschwindigkeit.
    // Die Kamera liefert oft seltener Bilder, als gezeichnet wird: Geglättet wird nur bei einem neuen
    // Kamerabild, und zwar über die echte Zeit zwischen zwei Kamerabildern.
    const s = this.seen;
    const fresh = p.at == null || p.at !== this.lastAt;
    const step = p.at != null && this.lastAt != null ? Math.max(0.001, (p.at - this.lastAt) / 1000) : dt;
    if (fresh) this.lastAt = p.at;
    // Taucht der Ball nach einer Lücke wieder auf oder springt er weit, gilt die neue Stelle sofort –
    // ohne Glättung und ohne Schwung aus dem Sprung, sonst schießt der Ring über das Ziel hinaus.
    const reappear = this.lostFor > 0.05 || Math.hypot(x - s.x, y - s.y) > 180;
    if (!b.visible || dt <= 0 || reappear) {
      s.x = x; s.y = y; s.vx = s.vy = 0;
      b.vx = b.vy = 0;
    } else if (fresh) {
      // Glättung je nach Tempo: Liegt der Ball fast still, wird kräftig beruhigt (kein Zittern),
      // bei schnellen Bewegungen folgt der Ring fast sofort (keine Verzögerung).
      const jump = Math.hypot(x - s.x, y - s.y);
      const k = Math.min(0.85, Math.max(0.25, 0.25 + jump / 160));
      const nx = s.x + (x - s.x) * k;
      const ny = s.y + (y - s.y) * k;
      b.vx = (nx - s.x) / step;
      b.vy = (ny - s.y) / step;
      s.vx += (b.vx - s.vx) * 0.6;
      s.vy += (b.vy - s.vy) * 0.6;
      s.x = nx; s.y = ny;
    }
    // Vorhalt gleicht die Verzögerung von Kamera und Beamer aus (0 = aus).
    // Dazu kommt, wie alt das letzte Kamerabild schon ist. Höchstens 200 (etwa 40 cm) voraus,
    // damit der Ring bei einem plötzlichen Richtungswechsel nicht weit überschießt.
    const lead = this.leadOff?.() ? 0 : (this.config.latency || 0) / 1000; // Maus: keine Verzögerung
    const age = lead && p.at != null ? Math.min(0.1, Math.max(0, (performance.now() - p.at) / 1000)) : 0;
    const at = lead ? predict(s, { x: s.vx, y: s.vy }, lead + age, 200) : s;
    b.x = at.x; b.y = at.y;
    if (!b.visible) b.vx = b.vy = 0;
    b.visible = true;
    this.lostFor = 0;
    this.trail.push({ x: b.x, y: b.y });
    if (this.trail.length > 14) this.trail.shift();
  }

  start() {
    const loop = (now) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000 || 0);
      this.lastTime = now;
      requestAnimationFrame(loop); // zuerst: Ein Fehler in einem Bild hält die Schleife nicht an
      this.frame(dt, now);
    };
    requestAnimationFrame(loop);
  }

  /**
   * Zählt die Bilder pro Sekunde und schaltet die Qualität herunter, wenn das Spiel dauerhaft
   * langsamer läuft, als der Bildschirm es zulässt. Als Maß gilt der beste bisher gesehene Wert
   * (höchstens 60): Ein Beamer mit 30 Bildern pro Sekunde gilt so nicht als „ruckelnd“.
   */
  watchPace(now) {
    const p = this.pace;
    p.frames++;
    if (!p.since) p.since = now;
    if (now - p.since < 2000) return;
    const fps = (p.frames * 1000) / (now - p.since);
    p.since = now;
    p.frames = 0;
    if (document.hidden) return;
    p.peak = Math.max(p.peak, Math.min(60, fps));
    // Nur das laufende Spiel zählt; in der Einrichtung wird absichtlich seltener gezeichnet.
    p.slow = !this.paused && !this.override && fps < p.peak * 0.8 ? p.slow + 1 : 0;
    if (p.slow >= 2 && this.quality < QUALITY.length - 1) {
      this.quality++;
      p.slow = 0;
      this.resize();
    }
  }

  /**
   * Bild der Vereinsanlage hinter Menü und Übungsauswahl (Szenen mit backdrop = true). Es füllt das
   * Feld und wird kräftig abgedunkelt (im weißen Modus aufgehellt), damit Aufnäher und Schrift klar
   * lesbar bleiben und kein buntes Licht die Ballerkennung stört.
   */
  drawBackdrop(ctx) {
    const img = this.backdrop, f = this.field;
    if (!this.scene?.backdrop || !img?.complete || !img.naturalWidth) return false;
    // Die Wiese ist grün. Bei einem grünen Ball wird das Bild grau gezeigt; sonst so farbig, wie es die
    // Ballerkennung gerade zulässt (backdropColor: 1 = volle Farbe, 0 = grau, siehe noteTrouble).
    const level = hueGap(110) < 40 ? 0 : this.backdropColor;
    // Einmal in genau der Größe des Felds vorbereiten (beste Güte beim Skalieren, Abdunklung gleich mit):
    // schärfer als jedes Bild neu zu skalieren, und schneller.
    const pw = Math.round(f.pw), ph = Math.round(f.ph);
    const key = `${ballKey()}|${level}|${img.src}|${pw}x${ph}|${this.inverted}`;
    if (this.backdropKey !== key) {
      const c = this.backdropCanvas ??= document.createElement('canvas');
      c.width = pw; c.height = ph;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.filter = `saturate(${(level * 1.25).toFixed(2)})`; // volle Farbe: etwas kräftiger als das Foto
      const k = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
      const w = img.naturalWidth * k, h = img.naturalHeight * k;
      g.drawImage(img, (pw - w) / 2, (ph - h) / 2, w, h);
      g.filter = 'none';
      g.fillStyle = this.inverted ? 'rgba(255,255,255,0.68)' : 'rgba(4,14,20,0.5)';
      g.fillRect(0, 0, pw, ph);
      this.backdropKey = key;
    }
    ctx.drawImage(this.backdropCanvas, 0, 0, f.w, f.h);
    return true;
  }

  /**
   * Meldung der Ballerkennung, wie schwierig es gerade ist (0 bis 1). Solange das Vereinsbild zu sehen
   * ist und die Erkennung sich schwertut, wird das Bild in Stufen blasser (bis grau); läuft sie lange
   * gut, kommt die Farbe stufenweise zurück. Die Stufe wird gemerkt (config.backdropColor).
   */
  noteTrouble(trouble) {
    if (!this.scene?.backdrop) return;
    const now = performance.now() / 1000;
    const steps = [0, 0.35, 0.7, 1];
    let i = steps.indexOf(this.backdropColor);
    if (i < 0) i = steps.length - 1;
    if (trouble > 0.3 && i > 0 && now - (this.colorChanged ?? 0) > 3) i--;
    else if (trouble < 0.04 && i < steps.length - 1 && now - (this.colorChanged ?? 0) > 20) i++;
    else return;
    this.colorChanged = now;
    this.backdropColor = steps[i];
    this.onBackdropColor?.(this.backdropColor);
  }

  /** Gemalter Hintergrund der Themenwelt. Bleibt dunkel, damit er den Ball nicht überstrahlt. */
  drawBackground(ctx) {
    const f = this.field;
    if (this.drawBackdrop(ctx)) {
      this.floor.draw(ctx, this.ball, BALL_RADIUS * 2.4);
      return;
    }
    if (this.scene?.plain && (this.inverted || (THEMES[this.world] ?? THEMES.space).flat)) {
      // Bilder mit viel Kleinteiligem (Abzeichen, Karriere, Listen): einfarbiger Grund ohne Logo
      pauseLight(() => { ctx.fillStyle = this.inverted ? '#ffffff' : 'hsl(224 70% 6%)'; ctx.fillRect(0, 0, f.w, f.h); });
      return;
    }
    if (this.inverted) {
      // weißer Modus: eigener weißer Boden in Originalfarben, ohne dunkle Ränder
      pauseLight(() => {
        LIGHT_WORLD.paint(ctx, f, this.time, this.bloom, this.dots);
        this.floor.draw(ctx, this.ball, BALL_RADIUS * 2.4);
      });
      return;
    }
    (THEMES[this.world] ?? THEMES.space).paint(ctx, f, this.time, this.bloom, this.dots);
    // Spuren des Balls; direkt um den Ball bleibt es frei, damit kein farbiges Licht auf ihn fällt
    this.floor.draw(ctx, this.ball, BALL_RADIUS * 2.4);
    // Ränder weich abdunkeln (nicht im flachen Vereinsdesign: dort bleibt der Boden ein einziger Ton)
    if ((THEMES[this.world] ?? THEMES.space).flat) return;
    const v = ctx.createRadialGradient(f.w / 2, f.h / 2, f.h * 0.45, f.w / 2, f.h / 2, Math.hypot(f.w, f.h) / 2);
    v.addColorStop(0, 'rgba(0,0,8,0)');
    v.addColorStop(1, 'rgba(0,0,8,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, f.w, f.h);
  }

  /** Weißer Modus ein/aus (aus den Einstellungen). */
  applyInvert() {
    setLight(!!this.config.inverted);
    this.inverted = !!this.config.inverted;
  }

  /** Leuchtschweif und Ring um den Ball: zeigt, dass die Kamera ihn sieht. */
  drawBall(ctx) {
    const { ball, trail } = this;
    const color = 'hsl(200 100% 72%)';
    // Schweif nur auf Wunsch und nur in Weiß: farbige Schweife verwirren die Ballerkennung
    const showTrail = !!this.config.trail;
    const looks = ['#ffffff'];
    const fancy = !!this.trailLook;
    ctx.lineCap = 'round';
    for (let i = 1; showTrail && i < trail.length; i++) {
      ctx.strokeStyle = looks[0];
      // Nicht auf den Ball selbst leuchten: farbiges Licht würde seine Farbe für die Kamera verfälschen.
      if (Math.hypot(trail[i].x - ball.x, trail[i].y - ball.y) < BALL_RADIUS * 2) continue;
      const k = i / trail.length;
      ctx.globalAlpha = k * (fancy ? 0.75 : 0.4);
      ctx.lineWidth = 2 + k * BALL_RADIUS * (fancy ? 0.95 : 0.7);
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Freigeschaltete Schweife: Funken oder Sternchen, die hinter dem Ball zurückbleiben
    const sparkle = !showTrail ? 0 : this.trailLook === 'stars' || this.trailLook === 'gold' ? 2 : this.trailStyle;
    if (sparkle && Math.hypot(ball.vx, ball.vy) > 120 && Math.random() < 0.5) {
      this.sparks.push({ x: ball.x + (Math.random() - 0.5) * 50, y: ball.y + (Math.random() - 0.5) * 50, age: 0 });
    }
    this.sparks = this.sparks.filter((q) => (q.age += 1 / 60) < 0.6);
    for (const q of this.sparks) {
      if (Math.hypot(q.x - ball.x, q.y - ball.y) < BALL_RADIUS * 2) continue;
      ctx.globalAlpha = 1 - q.age / 0.6;
      if (sparkle >= 2) star(ctx, q.x, q.y, 9 * (1 - q.age), '#fff');
      else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, 4 * (1 - q.age) + 1, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    const r = BALL_RADIUS + 13;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#fff';
    glow(ctx, color, 16);
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    ctx.stroke();
    // zwei kreisende Bögen
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const o of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, r + 10, this.time * 3 + o, this.time * 3 + o + 0.9);
      ctx.stroke();
    }
    noGlow(ctx);
  }

  frame(dt, now) {
    const { ctx, canvas, field: f, ball } = this;
    this.time += dt;
    this.onFrame?.(dt);
    this.watchPace(now);
    // Solange die Einrichtung offen ist, liegt das Spielfeld nur blass im Hintergrund:
    // Dann reicht ein Bild von sechs, der Rest der Rechenzeit gehört der Kamera.
    if (this.paused && !this.override && this.pace.tick++ % 6) return;
    this.updateBall(dt);
    this.bloom += (this.bloomGoal - this.bloom) * Math.min(1, dt * 1.5);
    if (!this.paused) this.floor.update(dt, this.ball, this.inverted ? 'light' : this.world);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Kalibrier- und Messbilder und der Test-Ball müssen genau so aussehen wie gewollt
    this.colors.on = !this.override;
    this.applyInvert();
    if (this.override) {
      this.override(ctx, canvas.width, canvas.height);
    } else if (this.scene) {
      if (!this.paused) this.scene.update(dt, ball);
      this.shakeAmt *= Math.max(0, 1 - 7 * dt);
      ctx.save();
      ctx.translate(f.x + f.pw / 2, f.y + f.ph / 2);
      ctx.rotate(f.rot);
      ctx.scale(f.scale, f.scale);
      ctx.translate(-f.w / 2, -f.h / 2);
      ctx.beginPath();
      ctx.rect(0, 0, f.w, f.h);
      ctx.clip();
      this.drawBackground(ctx);
      ctx.save();
      if (this.shakeAmt > 0.5) {
        ctx.translate((Math.random() - 0.5) * this.shakeAmt, (Math.random() - 0.5) * this.shakeAmt);
      }
      this.scene.draw(ctx);
      drawPings(ctx);
      // Störstellen: Was die Kamera dort für den Ball hielt, ist gemalt – die Stelle wird grau
      if (this.grayspots?.length) pauseLight(() => paintGray(ctx, this.grayspots));
      if (ball.visible) this.drawBall(ctx);
      ctx.restore();
      if (this.config.dim > 0) {
        // Projektion abdunkeln: weniger Licht auf dem Ball, falls die Kamera ihn sonst schlecht erkennt
        // (auch im weißen Modus wirklich dunkler, deshalb ohne Umrechnung)
        pauseLight(() => {
          ctx.fillStyle = `rgba(0,0,0,${Math.min(0.7, this.config.dim)})`;
          ctx.fillRect(0, 0, f.w, f.h);
        });
      }
      if (this.fade > 0) {
        // Szenenwechsel: ein kurzer Schnitt, keine lange Blende
        ctx.fillStyle = `rgba(2,4,14,${this.fade})`;
        ctx.fillRect(0, 0, f.w, f.h);
        this.fade = Math.max(0, this.fade - dt * 12);
      }
      // Bildschirme mit eigener Fußzeile (Profil, Sammlung, Bestenliste) blenden den Hinweis aus
      const note = this.scene?.hideNote ? null : this.note?.();
      if (note) {
        // dauerhafter Hinweis am unteren Feldrand (z. B. Übungsmodus)
        ctx.font = `500 22px ${theme.family}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const nw = ctx.measureText(note).width + 36;
        // in beiden Modi gleich: dunkles Schild, helle Schrift
        pauseLight(() => {
          ctx.fillStyle = '#0a1230';
          ctx.beginPath();
          ctx.roundRect(f.w / 2 - nw / 2, f.h - 44, nw, 34, 17);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(note, f.w / 2, f.h - 26);
        });
      }
      ctx.restore();
      // Test-Ball: ein gemalter „Ball“ an der Maus, den die Kamera wie einen echten Ball filmt
      const fake = this.fakeBall?.();
      if (fake) {
        this.colors.on = false;
        ctx.fillStyle = fake.color;
        ctx.beginPath();
        ctx.arc(fake.x * canvas.width, fake.y * canvas.height, BALL_RADIUS * 0.8 * f.scale, 0, Math.PI * 2);
        ctx.fill();
        this.colors.on = true;
      }
    }

    if (this.toast && now < this.toast.until) {
      const size = Math.round(canvas.height * 0.032);
      ctx.font = `600 ${size}px ${theme.family}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const w = ctx.measureText(this.toast.msg).width + size * 2;
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillRect((canvas.width - w) / 2, canvas.height - size * 3.2, w, size * 2);
      ctx.fillStyle = '#fff';
      ctx.fillText(this.toast.msg, canvas.width / 2, canvas.height - size * 2.2);
    }
  }
}

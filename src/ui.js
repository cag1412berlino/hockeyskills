// Bedienelemente der projizierten Oberfläche: Symbole, Buttons, die man auslöst,
// indem man den Ball kurz darauf liegen lässt, Sprechblase und Konfetti.
// Zeichen-Grundlagen und Figuren werden von hier aus weitergereicht, damit ein Import genügt.
import { theme, tone, text, star } from './draw.js';
import { withInk, pauseLight, isLight } from './colorguard.js';
import { tr } from './i18n.js';

export * from './draw.js';
export * from './characters.js';

/** Herz für die Lebensanzeige; x, y ist die Mitte. */
export function heart(ctx, x, y, size, color) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.85);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.75, y - s * 1.15, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.75, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.85);
  ctx.fillStyle = color;
  ctx.fill();
}

const stroke = (ctx, r) => {
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
};

/** Symbole, jeweils um den Nullpunkt gezeichnet, r = Radius des Buttons. */
export const icons = {
  /** Krone: erster Platz und Wochensieger. Gefüllt in der aktuellen Füllfarbe des Aufrufers (Standard Gold). */
  crown(ctx, r, color = '#ffd76a') {
    ctx.save();
    ctx.lineJoin = 'round';
    // Zacken mit Kugeln an den Spitzen, darunter ein Band mit Edelsteinen
    const spikes = () => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, r * 0.18); ctx.lineTo(-r * 0.58, -r * 0.3); ctx.lineTo(-r * 0.26, -r * 0.04);
      ctx.lineTo(0, -r * 0.42); ctx.lineTo(r * 0.26, -r * 0.04); ctx.lineTo(r * 0.58, -r * 0.3); ctx.lineTo(r * 0.5, r * 0.18);
      ctx.closePath();
    };
    const g = ctx.createLinearGradient(0, -r * 0.45, 0, r * 0.36);
    g.addColorStop(0, '#fff1b0');
    g.addColorStop(0.45, color);
    g.addColorStop(1, '#c98a1a');
    spikes();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.strokeStyle = '#9a6410';
    ctx.stroke();
    for (const [x, y] of [[-0.58, -0.3], [0, -0.42], [0.58, -0.3]]) {
      ctx.beginPath(); ctx.arc(x * r, y * r, r * 0.075, 0, Math.PI * 2);
      ctx.fillStyle = '#fff6cf'; ctx.fill(); ctx.stroke();
    }
    // Band
    ctx.beginPath(); ctx.roundRect(-r * 0.54, r * 0.14, r * 1.08, r * 0.22, r * 0.05);
    ctx.fillStyle = g; ctx.fill(); ctx.stroke();
    // Edelsteine: Vereinsblau in der Mitte, weiß daneben
    for (const [x, c, s] of [[0, '#1f5fbf', 0.075], [-0.3, '#ffffff', 0.05], [0.3, '#ffffff', 0.05]]) {
      ctx.beginPath(); ctx.arc(x * r, r * 0.25, s * r, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill();
      ctx.lineWidth = Math.max(1, r * 0.025); ctx.stroke();
    }
    // Glanz
    ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.08); ctx.lineTo(-r * 0.47, -r * 0.2);
    ctx.lineCap = 'round'; ctx.lineWidth = r * 0.05; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke();
    ctx.restore();
  },
  /** Schatzkiste: Sammlung und Tagesaufgaben */
  chest(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.06); ctx.quadraticCurveTo(-r * 0.42, -r * 0.42, 0, -r * 0.42);
    ctx.quadraticCurveTo(r * 0.42, -r * 0.42, r * 0.42, -r * 0.06);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-r * 0.42, -r * 0.06, r * 0.84, r * 0.42); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.roundRect(-r * 0.08, -r * 0.14, r * 0.16, r * 0.2, r * 0.04); ctx.fill();
  },
  /** Pokal: Punkte-Rangliste */
  trophy(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.42); ctx.lineTo(r * 0.3, -r * 0.42);
    ctx.quadraticCurveTo(r * 0.3, r * 0.12, 0, r * 0.14);
    ctx.quadraticCurveTo(-r * 0.3, r * 0.12, -r * 0.3, -r * 0.42);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); ctx.stroke();
    ctx.beginPath();
    // Henkel
    ctx.moveTo(-r * 0.3, -r * 0.32); ctx.quadraticCurveTo(-r * 0.56, -r * 0.3, -r * 0.24, -r * 0.02);
    ctx.moveTo(r * 0.3, -r * 0.32); ctx.quadraticCurveTo(r * 0.56, -r * 0.3, r * 0.24, -r * 0.02);
    // Fuß
    ctx.moveTo(0, r * 0.14); ctx.lineTo(0, r * 0.36);
    ctx.moveTo(-r * 0.24, r * 0.42); ctx.lineTo(r * 0.24, r * 0.42);
    ctx.stroke();
  },
  /** Kalenderblatt: Rangliste der Woche */
  calendar(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    ctx.roundRect(-r * 0.4, -r * 0.34, r * 0.8, r * 0.76, r * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.1); ctx.lineTo(r * 0.4, -r * 0.1);
    ctx.moveTo(-r * 0.2, -r * 0.46); ctx.lineTo(-r * 0.2, -r * 0.24);
    ctx.moveTo(r * 0.2, -r * 0.46); ctx.lineTo(r * 0.2, -r * 0.24);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-r * 0.22 + (i % 3) * r * 0.22, r * 0.06 + Math.floor(i / 3) * r * 0.2, r * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  /** Schläger und Ball: Rangliste der meisten Spiele */
  stick(ctx, r) {
    stroke(ctx, r);
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    ctx.moveTo(r * 0.28, -r * 0.46); ctx.lineTo(-r * 0.14, r * 0.26);
    ctx.quadraticCurveTo(-r * 0.24, r * 0.44, -r * 0.42, r * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(r * 0.2, r * 0.3, r * 0.13, 0, Math.PI * 2); ctx.fill();
  },
  /** Medaille am Band: Rekorde */
  medal(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 0.48); ctx.lineTo(-r * 0.06, -r * 0.08);
    ctx.moveTo(r * 0.24, -r * 0.48); ctx.lineTo(r * 0.06, -r * 0.08);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, r * 0.16, r * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); ctx.stroke();
    star(ctx, 0, r * 0.16, r * 0.15, '#fff');
  },
  /** Zwei Figuren: Spieler wechseln oder alle Altersklassen */
  people(ctx, r) {
    stroke(ctx, r);
    for (const [x, k] of [[-r * 0.18, 1], [r * 0.22, 0.8]]) {
      ctx.beginPath(); ctx.arc(x, -r * 0.2 * k, r * 0.15 * k, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, r * 0.36, r * 0.3 * k, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  },
  back(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    ctx.moveTo(r * 0.4, 0); ctx.lineTo(-r * 0.4, 0);
    ctx.moveTo(-r * 0.05, -r * 0.35); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r * 0.05, r * 0.35);
    ctx.stroke();
  },
  /** Unendlich-Zeichen: freies Spiel ohne Ende */
  infinity(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      const d = 1 + Math.sin(t) ** 2;
      const x = (r * 0.45 * Math.cos(t)) / d, y = (r * 0.45 * Math.sin(t) * Math.cos(t)) / d;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
  },
  close(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.3); ctx.lineTo(r * 0.3, r * 0.3);
    ctx.moveTo(r * 0.3, -r * 0.3); ctx.lineTo(-r * 0.3, r * 0.3);
    ctx.stroke();
  },
  replay(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, -Math.PI * 0.2, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-r * 0.02, -r * 0.68); ctx.lineTo(r * 0.3, -r * 0.42); ctx.lineTo(-r * 0.02, -r * 0.16);
    ctx.closePath();
    ctx.fill();
  },
  home(ctx, r) {
    stroke(ctx, r);
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, 0); ctx.lineTo(0, -r * 0.42); ctx.lineTo(r * 0.45, 0);
    ctx.moveTo(-r * 0.3, -r * 0.05); ctx.lineTo(-r * 0.3, r * 0.4); ctx.lineTo(r * 0.3, r * 0.4); ctx.lineTo(r * 0.3, -r * 0.05);
    ctx.stroke();
  },
  /** n Pfeile nach rechts: 1 = langsam, 3 = schnell. */
  speed: (n) => (ctx, r) => {
    const s = r * 0.2;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * s * 1.5;
      ctx.beginPath();
      ctx.moveTo(x - s * 0.6, -s); ctx.lineTo(x + s * 0.6, 0); ctx.lineTo(x - s * 0.6, s);
      ctx.closePath();
      ctx.fill();
    }
  },
  stars: (n) => (ctx, r) => {
    const s = r * 0.2;
    for (let i = 0; i < n; i++) star(ctx, (i - (n - 1) / 2) * s * 2.6, 0, s);
  },
};

// Vereinsblau als Tinte auf weißen Aufnähern und der grüne Faden für Fortschritt.
// Grün liegt weit weg von den üblichen Ballfarben (Orange, Pink, Gelb) und bleibt deshalb, wie es ist.
const INK = '222 80% 16%';
const ROYAL = 'hsl(222 85% 40%)';
const THREAD = 'hsl(150 90% 55%)';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
// Ringe, die beim Auslösen eines Knopfs abspringen (die Engine zeichnet sie über jede Szene)
const pings = [];
export function drawPings(ctx) {
  const t = now();
  while (pings.length && t - pings[0].t > 0.4) pings.shift();
  for (const p of pings) {
    const k = (t - p.t) / 0.4, e = 1 - (1 - k) ** 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1 + 0.55 * e), 0, Math.PI * 2);
    ctx.lineWidth = Math.max(3, p.r * 0.14 * (1 - k));
    ctx.strokeStyle = `rgba(255,255,255,${(1 - k).toFixed(3)})`;
    ctx.stroke();
  }
}

/** Runder Aufnäher als Button. Löst aus, wenn der Ball `dwell` Sekunden darauf liegt (oder per Mausklick). */
export class DwellButton {
  constructor({ x, y, r, dwell = 1, color = '#fff', icon = null, label = '', sub = '', onActivate }) {
    Object.assign(this, { x, y, r, dwell, color, icon, label, sub, onActivate });
    this.progress = 0;
    // Liegt der Ball beim Erscheinen schon auf dem Button, muss er ihn erst einmal verlassen.
    this.armed = false;
  }

  contains(x, y) {
    return Math.hypot(x - this.x, y - this.y) < this.r;
  }

  /** Gibt true zurück, wenn der Button gerade ausgelöst hat. */
  update(dt, ball) {
    const inside = ball.visible && this.contains(ball.x, ball.y);
    // Wo der Ball auf oder dicht am Aufnäher liegt, wird ein weißer Fleck gemalt (siehe patch).
    // Geht der Ball dort kurz verloren, bleibt der Fleck noch stehen, damit die Kamera ihn wiederfindet.
    const reach = this.r + theme.ballRadius * 1.1;
    if (ball.visible) this.under = Math.hypot(ball.x - this.x, ball.y - this.y) < reach ? { x: ball.x, y: ball.y, t: 1.5 } : null;
    else if (this.under && (this.under.t -= dt) <= 0) this.under = null;
    if (!this.armed) {
      if (!inside) this.armed = true;
      return false;
    }
    if (!inside) {
      this.progress = Math.max(0, this.progress - dt * 2);
      return false;
    }
    this.progress += dt / this.dwell;
    if (this.progress < 1) return false;
    this.progress = 0;
    this.armed = false;
    this.fire();
    return true;
  }

  /**
   * Aufnäher: flache, volle Fläche mit weißer Kante und einer feinen Ziernaht. Schwerpunkte sind blau
   * mit weißem Symbol, die übrigen weiß mit blauem Symbol. Keine Verläufe, kein Schein – auf dem Boden
   * zählt der Kontrast; nur ein harter, leichter Schatten gibt den Symbolen etwas Tiefe.
   */
  /** Löst aus: Ein Ring springt vom Knopf ab (auch über den Szenenwechsel hinweg sichtbar). */
  fire() {
    pings.push({ x: this.x, y: this.y, r: this.r, t: now() });
    this.onActivate();
  }

  draw(ctx) {
    // Liegt der Ball auf dem Knopf, wird der ganze Aufnäher weiß: Weißes Licht zeigt den Ball, wie er ist
    // (auf Blau verlor ihn die Kamera), und das Kind sieht sofort, welcher Knopf gemeint ist.
    const white = this.color === '#fff' || !!this.under;
    // Blaue Aufnäher bleiben auch im weißen Modus blau mit weißem Symbol (ohne Umrechnung);
    // weiße Aufnäher werden dort dunkel mit hellem Symbol.
    // Liegt der Ball darauf, bleibt der Fleck auch im weißen Modus wirklich weiß: Umgerechnet würde er
    // schwarz – im Dunkeln sieht die Kamera den Ball nicht mehr. Ein blauer Rand hebt ihn vom weißen Boden ab.
    if (this.under) pauseLight(() => this.patch(ctx, true, isLight()));
    else if (white) this.patch(ctx, true);
    else pauseLight(() => this.patch(ctx, false));
    if (!this.label && !this.sub) return;
    // Lange Namen brechen in zwei Zeilen um, statt in den Nachbarn zu laufen
    const size = Math.min(40, 26 + this.r * 0.12);
    let lines = this.label ? [this.label] : [];
    if (this.label && this.maxLabel) {
      ctx.font = `600 ${size}px ${theme.family}`;
      const words = tr(this.label).split(' ');
      if (ctx.measureText(this.label).width > this.maxLabel && words.length > 1) {
        // an der Stelle teilen, an der beide Zeilen am ausgeglichensten sind
        let best = 1, diff = Infinity;
        for (let i = 1; i < words.length; i++) {
          const d = Math.abs(ctx.measureText(words.slice(0, i).join(' ')).width - ctx.measureText(words.slice(i).join(' ')).width);
          if (d < diff) { diff = d; best = i; }
        }
        lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
      }
    }
    lines.forEach((line, i) => text(ctx, line, this.x, this.y + this.r + 42 + i * size * 1.08, size, '#fff', 'center', 0, 600));
    if (this.sub) text(ctx, this.sub, this.x, this.y + this.r + 80 + (Math.max(1, lines.length) - 1) * size * 1.08, 24, '#fff', 'center', 0, 500);
  }

  patch(ctx, white, edge = false) {
    const { x, y } = this;
    const r = this.r * (1 + 0.04 * this.progress);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    // Vereinsdesign: ein einziges Königsblau für alle blauen Aufnäher, die Symbole unterscheiden sie
    ctx.fillStyle = white ? '#ffffff' : theme.world === 'club' ? ROYAL : tone(this.color, 40, 85);
    ctx.fill();
    if (!white || edge) {
      ctx.lineWidth = Math.max(4, r * 0.06);
      ctx.strokeStyle = edge ? ROYAL : '#ffffff';
      ctx.stroke();
    }
    if (this.progress > 0) {
      // Fortschritt: ein grüner Bogen läuft einmal um den Aufnäher
      ctx.beginPath();
      ctx.arc(x, y, r + 14, -Math.PI / 2, -Math.PI / 2 + this.progress * Math.PI * 2);
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      // auf weißem Boden ein dunkleres Grün, sonst verschwindet der Faden
      const thread = isLight() ? 'hsl(150 90% 28%)' : THREAD;
      pauseLight(() => { ctx.strokeStyle = thread; ctx.stroke(); });
    }
    // Ziernaht wie bei einem gestickten Aufnäher
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.86, 0, Math.PI * 2);
    ctx.setLineDash([r * 0.07, r * 0.055]);
    ctx.lineWidth = Math.max(1.5, r * 0.025);
    ctx.lineCap = 'round';
    if (white) withInk(INK, () => { ctx.strokeStyle = 'rgba(255,255,255,0.28)'; });
    else ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.stroke();
    ctx.restore();
    if (this.icon) {
      ctx.save();
      ctx.translate(x, y);
      // leichter Schatten unter dem Symbol, damit es nicht flach auf dem Stoff klebt
      ctx.shadowColor = white ? 'rgba(20,45,110,0.2)' : 'rgba(0,10,45,0.42)';
      ctx.shadowOffsetX = r * 0.02;
      ctx.shadowOffsetY = r * 0.04;
      ctx.shadowBlur = 0;
      if (white) withInk(INK, () => this.icon(ctx, r));
      else this.icon(ctx, r);
      ctx.restore();
    }
  }
}

/** Aktualisiert Buttons; bricht ab, sobald einer ausgelöst hat (die Szene kann dann gewechselt haben). */
export function updateButtons(buttons, dt, ball) {
  for (const b of buttons) if (b.update(dt, ball)) return true;
  return false;
}

export function clickButtons(buttons, x, y) {
  const b = buttons.find((btn) => btn.contains(x, y));
  if (b) b.fire();
  return !!b;
}

/** Sprechblase mit Text, die Spitze zeigt nach links unten (zum Maskottchen). */
export function bubble(ctx, str, x, y, size = 30) {
  ctx.font = `600 ${size}px ${theme.family}`;
  const w = ctx.measureText(str).width + size * 1.4, h = size * 1.9;
  // Blase und Spitze getrennt füllen: In einem gemeinsamen Pfad blieb dort, wo sie sich überlappen,
  // ein dunkles Dreieck stehen.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x + 22, y + h / 2 - 6);
  ctx.lineTo(x - 6, y + h / 2 + 18);
  ctx.lineTo(x + 50, y + h / 2 - 6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0b1d4a';
  ctx.fillText(str, x + size * 0.7, y + 2);
}

/**
 * Sprechblase mittig über einem Kopf: (cx, bottom) = Spitze der Blase, die nach unten zeigt.
 * Bleibt im Feld (left/right = Ränder). Weiß mit dunkler Schrift, auch im weißen Modus.
 */
export function bubbleAbove(ctx, str, cx, bottom, size = 32, left = 24, right = Infinity) {
  ctx.font = `600 ${size}px ${theme.family}`;
  const w = ctx.measureText(str).width + size * 1.4, h = size * 1.9;
  const x = Math.max(left, Math.min(right - w, cx - w / 2)), y = bottom - 22 - h;
  const tip = Math.max(x + h / 2, Math.min(x + w - h / 2, cx));
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0b1d4a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tip - 18, y + h - 2);
  ctx.lineTo(tip, bottom);
  ctx.lineTo(tip + 18, y + h - 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tip - 18, y + h);
  ctx.lineTo(tip, bottom);
  ctx.lineTo(tip + 18, y + h);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0b1d4a';
  ctx.fillText(str, x + w / 2, y + h / 2 + 2);
}

/** Konfetti-Regen in den Vereinsfarben. */
export class Confetti {
  constructor(width, colors, n = 110) {
    this.bits = Array.from({ length: n }, () => ({
      x: Math.random() * width, y: -40 - Math.random() * 500,
      vx: (Math.random() - 0.5) * 120, vy: 220 + Math.random() * 260,
      rot: Math.random() * 6, spin: (Math.random() - 0.5) * 12,
      size: 10 + Math.random() * 12, color: colors[Math.floor(Math.random() * colors.length)],
    }));
  }

  update(dt) {
    for (const b of this.bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.spin * dt;
    }
  }

  draw(ctx) {
    for (const b of this.bits) {
      if (b.y > 1040) continue;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2 * Math.abs(Math.cos(b.rot * 1.3)) + 2);
      ctx.restore();
    }
  }
}

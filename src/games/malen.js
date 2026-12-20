// Spiel "Malen": Das ganze Feld ist in Kästchen geteilt. Wo der Ball hinrollt, wird ausgemalt – Stück
// für Stück kommt ein echtes Bild zum Vorschein (Einhörner, Drachen, Fantasie-Hockey …). Ist alles
// bunt, steht das fertige Bild zwei Sekunden da, dann kommt das nächste. Keine Fehler, nur Farbe:
// gut für die Kleinen – und nebenbei viel Ballführen über das ganze Feld.
import { BALL_RADIUS } from '../engine.js';
import { text } from '../ui.js';
import { Fx } from './common.js';
import { PICTURES } from './pairmalen.js';
import { loadList, nextPicture, picture, drawCover } from '../malbilder.js';

const LEVELS = {
  // cell: Kästchengröße · reach: so breit malt der Ball (in Ballradien)
  1: { cell: 170, reach: 2.2 },
  2: { cell: 140, reach: 1.7 },
  3: { cell: 115, reach: 1.3 },
};
const TOP = 150;     // darüber stehen Punkte und Zeit
const SHOW = 2;      // so lange steht das fertige Bild da (Sekunden)

class Paint {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.done = 0;       // fertige Bilder
    this.reveal = 0;     // > 0: fertiges Bild wird gezeigt
    this.own = Math.floor(Math.random() * PICTURES.length); // eigene Bilder, falls keine echten da sind
    this.file = null;
    loadList().then(() => { if (!this.file && !this.painted.size) this.file = nextPicture(); });
    this.grid();
  }

  grid() {
    const { w, h } = this.env.field;
    const cell = this.p.cell * (1 - 0.05 * this.env.stage);
    this.box = { x: 30, y: TOP, w: w - 60, h: h - TOP - 30 };
    this.cols = Math.max(4, Math.round(this.box.w / cell));
    this.rows = Math.max(3, Math.round(this.box.h / cell));
    this.cw = this.box.w / this.cols;
    this.ch = this.box.h / this.rows;
    this.painted = new Set();
  }

  /** Nächstes Bild: echtes aus der Liste, sonst das nächste eigene. */
  next() {
    this.file = nextPicture();
    if (!this.file) this.own = (this.own + 1) % PICTURES.length;
    this.grid();
  }

  paintAt(x, y, reach) {
    const { env, fx, box } = this;
    let fresh = 0;
    for (const [dx, dy] of [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach], [reach * 0.7, reach * 0.7], [-reach * 0.7, reach * 0.7], [reach * 0.7, -reach * 0.7], [-reach * 0.7, -reach * 0.7]]) {
      const c = Math.floor((x + dx - box.x) / this.cw), r = Math.floor((y + dy - box.y) / this.ch);
      if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
      // Kästchen am Rand (und in den Ecken) zählen nur, wenn der Ball wirklich drin ist –
      // nicht schon, wenn er nur in die Nähe kommt
      if ((dx || dy) && (c === 0 || c === this.cols - 1 || r === 0 || r === this.rows - 1)) continue;
      const key = r * this.cols + c;
      if (this.painted.has(key)) continue;
      this.painted.add(key);
      fresh++;
      fx.burst(box.x + (c + 0.5) * this.cw, box.y + (r + 0.5) * this.ch, env.palette[(c + r) % env.palette.length], 6);
    }
    return fresh;
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    if (this.reveal > 0) {
      this.reveal -= dt;
      if (this.reveal <= 0) this.next();
      return;
    }
    if (!ball.visible) { this.last = null; return; }
    // entlang des Wegs seit dem letzten Bild malen (so geht bei schnellem Führen nichts verloren)
    const reach = BALL_RADIUS * this.p.reach;
    const from = this.last ?? ball;
    const n = Math.ceil(Math.hypot(ball.x - from.x, ball.y - from.y) / 15) + 1;
    let fresh = 0;
    for (let i = 1; i <= n; i++) fresh += this.paintAt(from.x + ((ball.x - from.x) * i) / n, from.y + ((ball.y - from.y) * i) / n, reach);
    this.last = { x: ball.x, y: ball.y };
    if (fresh) {
      env.combo(2 * fresh, 4);
      env.sound.pop(Math.min(5, 1 + (Math.floor(this.painted.size / 6) % 5)));
    }
    if (this.painted.size >= this.cols * this.rows) {
      // fertig: das ganze Bild zwei Sekunden zeigen, dann das nächste
      this.done++;
      const points = env.combo(30, 8);
      fx.text(env.field.w / 2, env.field.h / 2, `Bild fertig! +${points}`, '#fff', 64);
      fx.flash(0.25);
      env.sound.win?.();
      env.say(this.done === 1 ? 'Bild fertig!' : `Schon ${this.done} Bilder!`);
      this.reveal = SHOW;
    }
  }

  drawPicture(ctx) {
    const { box, env } = this;
    const img = picture(this.file);
    if (img) drawCover(ctx, img, box);
    else PICTURES[this.own](ctx, box, env.palette);
  }

  draw(ctx) {
    const { box, cw, ch } = this;
    const T = this.time;
    if (this.reveal > 0) {
      // das fertige Bild ganz, ohne Raster (nur in der Malfläche, nicht über die Anzeige oben)
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.w, box.h);
      ctx.clip();
      this.drawPicture(ctx);
      ctx.restore();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(box.x, box.y, box.w, box.h);
      this.fx.draw(ctx, this.env.field);
      return;
    }
    // ganz leicht aufgehellt: hier wird gemalt
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(box.x, box.y, box.w, box.h);
    // das Bild, nur in den ausgemalten Kästchen
    ctx.save();
    ctx.beginPath();
    for (const key of this.painted) {
      const c = key % this.cols, r = Math.floor(key / this.cols);
      ctx.rect(box.x + c * cw, box.y + r * ch, cw + 0.5, ch + 0.5);
    }
    ctx.clip();
    this.drawPicture(ctx);
    ctx.restore();
    // Kästchen-Raster
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let c = 0; c <= this.cols; c++) { ctx.moveTo(box.x + c * cw, box.y); ctx.lineTo(box.x + c * cw, box.y + box.h); }
    for (let r = 0; r <= this.rows; r++) { ctx.moveTo(box.x, box.y + r * ch); ctx.lineTo(box.x + box.w, box.y + r * ch); }
    ctx.stroke();
    // gegen Ende: die noch leeren Kästchen blinken, damit man die Lücken findet
    const all = this.cols * this.rows, left = all - this.painted.size;
    if (left <= Math.max(3, all * 0.2)) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + 0.4 * Math.sin(T * 6)})`;
      for (let key = 0; key < all; key++) {
        if (this.painted.has(key)) continue;
        const c = key % this.cols, r = Math.floor(key / this.cols);
        ctx.strokeRect(box.x + c * cw + 6, box.y + r * ch + 6, cw - 12, ch - 12);
      }
    }
    ctx.restore();
    if (left <= Math.max(3, all * 0.2)) text(ctx, left === 1 ? 'Noch 1 Kästchen!' : `Noch ${left} Kästchen`, this.env.field.w / 2, TOP - 22, 26, '#fff', 'center', 6, 600);
    else if (this.done) text(ctx, this.done === 1 ? '1 Bild fertig' : `${this.done} Bilder fertig`, this.env.field.w / 2, TOP - 22, 24, '#fff', 'center', 6, 600);
    this.fx.draw(ctx, this.env.field);
  }
}

export default {
  id: 'malen',
  hint: 'Führ den Ball über das ganze Feld – überall, wo er rollt, kommt das Bild zum Vorschein!',
  name: 'Malen',
  duration: 90,
  scale: [0.2, 0.25, 0.3],
  medals: [[240, 570, 890], [250, 600, 910], [260, 620, 920]],
  icon(ctx, r) {
    // Kästchen, zur Hälfte ausgemalt, darin ein Ball
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (i + j < 2) ctx.fillRect(r * (-0.45 + i * 0.3), r * (-0.32 + j * 0.32), r * 0.28, r * 0.3);
    ctx.lineWidth = r * 0.04;
    ctx.strokeRect(-r * 0.45, -r * 0.32, r * 0.88, r * 0.62);
    ctx.beginPath(); ctx.arc(r * 0.25, r * 0.14, r * 0.1, 0, Math.PI * 2); ctx.fill();
  },
  create: (env) => new Paint(env),
};

// Zu zweit – „Pass-Malen“: Die Mitte ist in Kästchen geteilt. Jeder Pass malt die Kästchen aus, durch
// die er rollt – Stück für Stück kommt ein Bild zum Vorschein. Es gibt keine Fehler, nur Farbe:
// gut für die Kleinen.
import { Fx } from './common.js';
import { text } from '../ui.js';
import { BALL_RADIUS } from '../engine.js';
import { loadList, nextPicture, picture, drawCover } from '../malbilder.js';
import { PassWatch, drawSides, drawTurn, ease, sides, pairIcon, sideways, above, upright } from './pair.js';

const LEVELS = {
  1: { cell: 150 },
  2: { cell: 125 },
  3: { cell: 105 },
};

/** Die Bilder, die nach und nach erscheinen. box = { x, y, w, h }, c = Spielfarben. */
export const PICTURES = [
  // Regenbogen
  (ctx, b, c) => {
    ctx.fillStyle = '#ffcf4d'; ctx.fillRect(b.x, b.y, b.w, b.h); // Hintergrund, damit kein Kästchen leer aussieht
    const cx = b.x + b.w / 2, cy = b.y + b.h * 1.05;
    [c[0], c[1], c[2], c[3], '#ffffff'].forEach((col, i) => {
      ctx.beginPath(); ctx.arc(cx, cy, b.h * (1 - i * 0.16), Math.PI, 0); ctx.lineWidth = b.h * 0.16; ctx.strokeStyle = col; ctx.stroke();
    });
  },
  // Sonne
  (ctx, b, c) => {
    ctx.fillStyle = c[0]; ctx.fillRect(b.x, b.y, b.w, b.h);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = b.h * 0.3;
    ctx.fillStyle = c[1];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.12) * r * 1.2, cy + Math.sin(a - 0.12) * r * 1.2);
      ctx.lineTo(cx + Math.cos(a) * r * 2.6, cy + Math.sin(a) * r * 2.6);
      ctx.lineTo(cx + Math.cos(a + 0.12) * r * 1.2, cy + Math.sin(a + 0.12) * r * 1.2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  },
  // Herz
  (ctx, b, c) => {
    const cx = b.x + b.w / 2, cy = b.y + b.h * 0.5, r = b.h * 0.5;
    ctx.fillStyle = c[0];
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.9);
    ctx.bezierCurveTo(cx - r * 1.6, cy - r * 0.1, cx - r * 0.7, cy - r * 1.2, cx, cy - r * 0.4);
    ctx.bezierCurveTo(cx + r * 0.7, cy - r * 1.2, cx + r * 1.6, cy - r * 0.1, cx, cy + r * 0.9);
    ctx.fillStyle = '#ffffff'; ctx.fill();
  },
  // Schläger und Ball
  (ctx, b, c) => {
    ctx.fillStyle = c[2]; ctx.fillRect(b.x, b.y, b.w, b.h);
    const cx = b.x + b.w * 0.45, cy = b.y + b.h * 0.15;
    ctx.lineCap = 'round'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = b.h * 0.09;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + b.h * 0.15, cy + b.h * 0.6);
    ctx.quadraticCurveTo(cx + b.h * 0.2, cy + b.h * 0.85, cx + b.h * 0.42, cy + b.h * 0.72); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + b.h * 0.75, cy + b.h * 0.68, b.h * 0.1, 0, Math.PI * 2); ctx.fillStyle = c[1]; ctx.fill();
  },
];

class PassPaint {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new PassWatch(env.field);
    this.pic = Math.floor(Math.random() * PICTURES.length);
    this.reveal = 0;  // > 0: das fertige Bild steht noch kurz ganz da (Sekunden)
    this.file = null; // echtes Bild aus assets/malbilder (sonst die eigenen gezeichneten Bilder)
    this.grid();
    loadList().then(() => { if (!this.file && !this.painted.size) this.file = nextPicture(); });
  }

  grid() {
    const { w } = this.env.field;
    const { top, bottom } = sides(this.env.field);
    const cell = this.p.cell * (1 - 0.06 * this.env.stage);
    this.cols = Math.max(4, Math.round((w - 80) / cell));
    this.rows = Math.max(2, Math.round((bottom - top - 20) / cell));
    this.box = { x: 40, y: top + 10, w: w - 80, h: bottom - top - 20 };
    this.cw = this.box.w / this.cols;
    this.ch = this.box.h / this.rows;
    this.painted = new Set();
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const ev = this.watch.update(dt, ball);
    if (this.reveal > 0) {
      this.reveal -= dt;
      if (this.reveal <= 0) {
        this.pic = (this.pic + 1) % PICTURES.length;
        this.file = nextPicture();
        this.grid();
      }
      return;
    }
    const seg = this.watch.seg;
    const from = this.watch.flight?.from ?? ev?.from;
    if (seg && from) {
      // entlang des Wegstücks in kleinen Schritten malen (so geht bei schnellen Pässen nichts verloren)
      const reach = BALL_RADIUS * 0.6 * ease(from);
      const n = Math.ceil(Math.hypot(seg.b.x - seg.a.x, seg.b.y - seg.a.y) / 12) + 1;
      let fresh = 0;
      for (let i = 0; i <= n; i++) {
        const x = seg.a.x + ((seg.b.x - seg.a.x) * i) / n, y = seg.a.y + ((seg.b.y - seg.a.y) * i) / n;
        for (const [dx, dy] of [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]]) {
          const c = Math.floor((x + dx - this.box.x) / this.cw), r = Math.floor((y + dy - this.box.y) / this.ch);
          if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
          const key = r * this.cols + c;
          if (this.painted.has(key)) continue;
          this.painted.add(key);
          fresh++;
          fx.burst(this.box.x + (c + 0.5) * this.cw, this.box.y + (r + 0.5) * this.ch, env.palette[(c + r) % 4], 6);
        }
      }
      if (fresh) {
        env.combo(3 * fresh, 8);
        env.sound.pop(Math.min(5, 1 + Math.floor(this.painted.size / 6) % 5));
      }
      if (this.painted.size >= this.cols * this.rows) { // fertig erst, wenn wirklich jedes Kästchen bunt ist
        const points = env.combo(30, 8);
        fx.text(env.field.w / 2, sides(env.field).mid, `Bild fertig! +${points}`, '#fff', 56);
        fx.flash(0.3);
        env.say('Bild fertig!');
        this.reveal = 2; // fertiges Bild 2 Sekunden ganz zeigen, dann das nächste
      }
    }
    if (ev?.type === 'stuck') { const at = above(env, ev.x, ev.y, 60); fx.text(at.x, at.y, 'Liegen geblieben – holen!', '#fff', 34); }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const T = this.time;
    drawSides(ctx, field, T, this.watch.flight?.from ?? this.watch.side);
    const { box, cw, ch } = this;
    // das Bild, nur in den ausgemalten Kästchen
    ctx.save();
    ctx.beginPath();
    for (const key of this.painted) {
      const c = key % this.cols, r = Math.floor(key / this.cols);
      ctx.rect(box.x + c * cw, box.y + r * ch, cw + 0.5, ch + 0.5);
    }
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(box.x, box.y, box.w, box.h);
    // das Bild aufrecht (im gedrehten Feld sind Breite und Höhe vertauscht)
    const bw = env.rotated ? box.h : box.w, bh = env.rotated ? box.w : box.h;
    const img = picture(this.file);
    upright(ctx, env, box.x + box.w / 2, box.y + box.h / 2, () => {
      const b = { x: -bw / 2, y: -bh / 2, w: bw, h: bh };
      if (img) drawCover(ctx, img, b); else PICTURES[this.pic](ctx, b, env.palette);
    });
    ctx.restore();
    if (this.reveal > 0) { // das fertige Bild ohne Raster
      if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, 90);
      this.fx.draw(ctx, field);
      return;
    }
    // Kästchen-Raster
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    for (let c = 0; c <= this.cols; c++) { ctx.beginPath(); ctx.moveTo(box.x + c * cw, box.y); ctx.lineTo(box.x + c * cw, box.y + box.h); ctx.stroke(); }
    for (let r = 0; r <= this.rows; r++) { ctx.beginPath(); ctx.moveTo(box.x, box.y + r * ch); ctx.lineTo(box.x + box.w, box.y + r * ch); ctx.stroke(); }
    // gegen Ende: die noch weißen Kästchen blinken, damit man die Lücken findet
    const all = this.cols * this.rows, left = all - this.painted.size;
    if (left <= Math.max(3, all * 0.25)) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + 0.4 * Math.sin(T * 6)})`;
      for (let key = 0; key < all; key++) {
        if (this.painted.has(key)) continue;
        const c = key % this.cols, r = Math.floor(key / this.cols);
        ctx.strokeRect(box.x + c * cw + 6, box.y + r * ch + 6, cw - 12, ch - 12);
      }
    }
    ctx.restore();
    if (left <= Math.max(3, all * 0.25)) {
      const at = above(env, box.x + box.w / 2, box.y, -40);
      text(ctx, left === 1 ? 'Noch 1 Kästchen!' : `Noch ${left} Kästchen`, env.rotated ? box.x + box.w - 30 : at.x, env.rotated ? box.y + box.h / 2 : at.y, 26, '#fff', 'center', 0, 600);
    }
    if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, 90);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'pairmalen',
  pair: true,
  hint: 'Jeder Pass malt die Kästchen aus, durch die er rollt – malt zusammen das ganze Bild frei!',
  name: 'Pass-Malen',
  duration: 90,
  scale: [0.4, 0.45, 0.5],
  medals: [[250, 490, 690], [260, 530, 760], [300, 640, 910]],
  icon: pairIcon((ctx, r) => {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) ctx.fillRect(r * (-0.42 + i * 0.28), r * (-0.3 + j * 0.3), r * 0.26, r * 0.28);
    ctx.lineWidth = r * 0.03;
    ctx.strokeRect(-r * 0.42, -r * 0.3, r * 0.84, r * 0.58);
  }),
  create: sideways(PassPaint),
};

// Über Bande – "Zieher & Bande": Hinter der Passlinie erst Vorhand und Rückhand im Wechsel ziehen –
// der Ball muss nacheinander zu Punkten auf der Vorhand- und der Rückhandseite (V und R) –, dann aus
// dem Lauf an die Bande spielen und den zurückkommenden Ball annehmen. Von dort beginnt die nächste
// Zieher-Reihe. Auf höheren Stufen sind es mehr Zieher, sie liegen weiter auseinander, und die Zeit
// für die Annahme wird knapper.
import { Fx } from './common.js';
import { tr } from '../i18n.js';
import { BankWatch, Receive, boardRange, drawBoard, drawPassLine, drawZone, mirror, PASS_Y, bankIcon } from './bank.js';

const LEVELS = {
  1: { n: 2, wide: [150, 230], r: 62, zone: 130, time: 5 },
  2: { n: 3, wide: [200, 300], r: 54, zone: 110, time: 4.4 },
  3: { n: 4, wide: [240, 360], r: 48, zone: 92, time: 3.8 },
};

class BankPulls {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.recv = new Receive();
    this.state = 'zig'; // zig: Zieher-Punkte abfahren · pass: an die Bande · receive: annehmen
    this.makeZig(env.field.w / 2);
  }

  /** Neue Zieher-Reihe hinter der Linie, abwechselnd Vorhand- und Rückhandseite, mittig um cx. */
  makeZig(cx) {
    const { field, lefty, stage } = this.env;
    const b = boardRange(field);
    const hand = lefty ? -1 : 1;
    const r = this.p.r * (1 - 0.04 * stage);
    const mid = Math.max(b.x0 + 260, Math.min(b.x1 - 260, cx));
    const first = Math.random() < 0.5 ? 1 : -1; // mal mit Vorhand, mal mit Rückhand anfangen
    const top = PASS_Y + r + 60, bottom = field.h - r - 80;
    this.marks = Array.from({ length: this.p.n }, (_, i) => {
      const s = (i % 2 ? -first : first) * hand; // +1 = Vorhandseite
      const wide = this.p.wide[0] + Math.random() * (this.p.wide[1] - this.p.wide[0]);
      const x = Math.max(r + 30, Math.min(field.w - r - 30, mid + s * wide));
      const y = bottom - ((bottom - top) * i) / Math.max(1, this.p.n - 1) * 0.8;
      return { x, y, r, fore: s * hand > 0 };
    });
    this.idx = 0;
    this.zigAt = this.time;
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (this.state === 'zig') {
      const m = this.marks[this.idx];
      if (ball.visible && Math.hypot(ball.x - m.x, ball.y - m.y) < m.r + 10) {
        env.combo(1, 4);
        env.sound.pop(Math.min(5, this.idx + 1));
        fx.ring(m.x, m.y, env.palette[m.fore ? 1 : 0], m.r * 1.8);
        this.idx++;
        if (this.idx >= this.marks.length) {
          this.state = 'pass';
          fx.text(m.x, m.y - 70, 'Und jetzt an die Bande!', '#fff', 42);
        }
      }
      return;
    }
    if (this.state === 'pass') {
      if (!hit) return;
      if (hit.from.y < PASS_Y - 60) { fx.text(hit.x, 150, 'Von hinter der Linie!', '#fff', 40); return; }
      const back = mirror(hit.from, hit.x);
      const z = this.p.zone * (1 - 0.04 * env.stage);
      this.zone = { x: Math.max(z + 20, Math.min(env.field.w - z - 20, back.x)), y: Math.max(PASS_Y + z + 20, Math.min(env.field.h - z - 20, back.y)), r: z };
      this.state = 'receive';
      this.left = this.p.time / env.ramp;
      this.recv.reset();
      env.sound.blip();
      return;
    }
    // Annahme
    this.left -= dt;
    if (this.recv.update(dt, ball, this.zone)) {
      const points = env.combo(6, 6, { par: 6 + this.p.n, took: this.time - this.zigAt + 1 });
      env.sound.pop(env.mult);
      fx.ring(this.zone.x, this.zone.y, env.palette[1], this.zone.r * 1.6);
      fx.text(this.zone.x, this.zone.y - 60, `Angenommen! +${points}`, env.palette[1], 46);
      this.state = 'zig';
      this.makeZig(this.zone.x);
      return;
    }
    if (this.left <= 0) {
      env.miss();
      env.sound.bad();
      fx.text(this.zone.x, this.zone.y - 60, 'Nicht angenommen', '#fff', 40);
      this.state = 'zig';
      this.makeZig(ball.visible ? ball.x : env.field.w / 2);
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const [c0, c1] = env.palette;
    const T = this.time;
    drawBoard(ctx, field, T);
    drawPassLine(ctx, field, T, 'Zieher hinter der Linie');
    if (this.state === 'zig') {
      // Weg der Zieher-Reihe
      ctx.save();
      ctx.setLineDash([6, 16]);
      ctx.lineDashOffset = -T * 30;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      this.marks.slice(this.idx).forEach((m, i) => (i ? ctx.lineTo(m.x, m.y) : ctx.moveTo(m.x, m.y)));
      ctx.stroke();
      ctx.restore();
      this.marks.forEach((m, i) => {
        if (i < this.idx) return;
        const now = i === this.idx;
        const z = { ...m, r: m.r * (now ? 1 + 0.08 * Math.sin(T * 6) : 1) };
        drawZone(ctx, z, m.fore ? c1 : c0, T, now ? (m.fore ? 'Vorhand' : 'Rückhand') : '', now ? 1 : 0.45);
        ctx.save();
        ctx.globalAlpha = now ? 1 : 0.5;
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.round(m.r * 0.9)}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tr(m.fore ? 'Vorhand' : 'Rückhand')[0], m.x, m.y + 2); // V/R, englisch F/B
        ctx.restore();
      });
    } else if (this.state === 'pass') {
      const b = boardRange(field);
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(T * 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x0, 0, b.x1 - b.x0, 14);
      ctx.restore();
    } else {
      drawZone(ctx, this.zone, c1, T, 'annehmen', 1);
      ctx.beginPath();
      ctx.arc(this.zone.x, this.zone.y, this.zone.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0, this.left / (this.p.time / env.ramp)) * Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.stroke();
    }
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandzieher',
  board: true,
  hint: 'Hinter der Linie Vorhand und Rückhand ziehen (V und R), dann an die Bande und annehmen!',
  name: 'Zieher & Bande',
  duration: 60,
  scale: 2.8,
  medals: [[190, 660, 1780], [130, 500, 1600], [130, 460, 1390]],
  icon: bankIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.45); ctx.lineTo(r * 0.1, r * 0.25); ctx.lineTo(-r * 0.25, r * 0.05); ctx.lineTo(0, -r * 0.42); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.4, r * 0.45, r * 0.1, 0, Math.PI * 2); ctx.fill();
  }),
  create: (env) => new BankPulls(env),
};

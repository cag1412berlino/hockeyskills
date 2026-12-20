// Zu zweit – „Ansage-Tore“: In der Mitte stehen mehrere Tore mit Zeichen (Stern, Herz, Kreis, Dreieck).
// Robin sagt an, durch welches der nächste Pass muss. Auf höheren Stufen tauschen die Tore ihre Plätze.
import { Fx } from './common.js';
import { star } from '../ui.js';
import { PassWatch, drawSides, drawTurn, ease, sides, pairIcon, sideways, above, upright } from './pair.js';

const LEVELS = {
  1: { n: 3, k: 0.62, shuffle: false },
  2: { n: 3, k: 0.5, shuffle: true },
  3: { n: 4, k: 0.46, shuffle: true },
};
export const SIGNS = [
  { id: 'stern', say: 'Durch den Stern!' },
  { id: 'herz', say: 'Durch das Herz!' },
  { id: 'kreis', say: 'Durch den Kreis!' },
  { id: 'dreieck', say: 'Durch das Dreieck!' },
];

/** Zeichen eines Tors. */
function sign(ctx, id, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (id === 'stern') { star(ctx, x, y, r, color); return; }
  if (id === 'herz') {
    ctx.moveTo(x, y + r * 0.85);
    ctx.bezierCurveTo(x - r * 1.3, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.35);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.3, y - r * 0.1, x, y + r * 0.85);
  } else if (id === 'kreis') ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
  else { ctx.moveTo(x, y - r * 0.9); ctx.lineTo(x + r * 0.9, y + r * 0.7); ctx.lineTo(x - r * 0.9, y + r * 0.7); ctx.closePath(); }
  ctx.fill();
}

class CallGates {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new PassWatch(env.field);
    this.signs = SIGNS.slice(0, this.p.n).map((s) => s.id);
    this.order = [...this.signs]; // Reihenfolge der Tore von links nach rechts
    this.want = null;
    this.next();
  }

  /** Nächstes Zeichen ansagen (nie zweimal dasselbe hintereinander). */
  next() {
    const pool = this.signs.filter((s) => s !== this.want);
    this.want = pool[Math.floor(Math.random() * pool.length)];
    this.calledAt = this.time;
    this.env.say(SIGNS.find((s) => s.id === this.want).say);
  }

  /** Tore: { id, x, half } – gleichmäßig verteilt. */
  gates(side) {
    const { w } = this.env.field;
    const cell = (w - 80) / this.p.n;
    const half = Math.min(cell * 0.48, (cell * this.p.k * ease(side) * (1 - 0.05 * this.env.stage)) / 2);
    return this.order.map((id, i) => ({ id, x: 40 + cell * (i + 0.5), half }));
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const ev = this.watch.update(dt, ball);
    if (!ev) return;
    const { mid } = sides(env.field);
    if (ev.type === 'cross') {
      const gate = this.gates(ev.from).find((g) => Math.abs(ev.x - g.x) < g.half);
      if (gate?.id === this.want) {
        const points = env.combo(14, 7);
        env.sound.pop(Math.min(5, env.mult));
        fx.ring(gate.x, mid, env.palette[1], 130);
        const at = above(env, gate.x, mid, 90);
        fx.text(at.x, at.y, `Richtig! +${points}`, env.palette[1], 42);
      } else {
        env.miss();
        env.sound.bad();
        const at = above(env, ev.x, mid, 90);
        fx.text(at.x, at.y, gate ? 'Falsches Tor' : 'Daneben', '#fff', 38);
      }
      if (this.p.shuffle) this.order.sort(() => Math.random() - 0.5);
      this.next();
    } else if (ev.type === 'stuck') {
      const at = above(env, ev.x, ev.y, 60);
      fx.text(at.x, at.y, 'Liegen geblieben – holen!', '#fff', 34);
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const T = this.time;
    const side = this.watch.flight?.from ?? this.watch.side;
    drawSides(ctx, field, T, side);
    const { mid } = sides(field);
    for (const g of this.gates(side)) {
      const on = g.id === this.want;
      ctx.save();
      ctx.globalAlpha = on ? 1 : 0.4;
      ctx.fillStyle = on ? env.palette[1] : '#ffffff';
      for (const x of [g.x - g.half, g.x + g.half]) { ctx.beginPath(); ctx.roundRect(x - 10, mid - 60, 20, 120, 10); ctx.fill(); }
      const pulse = on ? 1 + 0.1 * Math.sin(T * 6) : 1;
      upright(ctx, env, g.x, mid, () => sign(ctx, g.id, 0, 0, Math.min(46, g.half * 0.6) * pulse, on ? '#ffffff' : 'rgba(255,255,255,0.8)'));
      ctx.restore();
    }
    if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, 90);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'pairansage',
  pair: true,
  hint: 'Robin sagt an, durch welches Tor der nächste Pass muss – Stern, Herz, Kreis oder Dreieck!',
  name: 'Ansage-Tore',
  duration: 90,
  scale: [0.45, 0.55, 0.65],
  medals: [[170, 420, 600], [220, 550, 790], [190, 650, 920]],
  icon: pairIcon((ctx, r) => {
    star(ctx, -r * 0.3, 0, r * 0.17, '#fff');
    ctx.beginPath(); ctx.arc(r * 0.3, 0, r * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.5); ctx.lineTo(-r * 0.3, r * 0.25); ctx.moveTo(-r * 0.3, -r * 0.25); ctx.lineTo(-r * 0.3, -r * 0.5); ctx.stroke();
  }),
  create: sideways(CallGates),
};

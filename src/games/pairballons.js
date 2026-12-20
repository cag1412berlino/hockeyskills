// Zu zweit – „Mitte abräumen“: In der Mitte schweben Ballons. Jeder Pass, der einen trifft, lässt ihn
// platzen. Gemeinsam räumt ihr die Mitte leer – dann kommt die nächste Ladung.
import { Fx } from './common.js';
import { BALL_RADIUS } from '../engine.js';
import { PassWatch, drawSides, drawTurn, ease, sides, segDist, pairIcon, sideways, above, upright } from './pair.js';

const LEVELS = {
  1: { n: 7, r: 58, drift: 0 },
  2: { n: 8, r: 50, drift: 40 },
  3: { n: 9, r: 42, drift: 70 },
};

class Balloons {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new PassWatch(env.field);
    this.round = 0;
    this.fill();
  }

  /** Neue Ballons, ohne dass sie sich überdecken. */
  fill() {
    const { w } = this.env.field;
    const { top, bottom } = sides(this.env.field);
    const r = this.p.r;
    this.balloons = [];
    for (let tries = 0; this.balloons.length < this.p.n && tries < 400; tries++) {
      const b = { x: r + 50 + Math.random() * (w - 2 * r - 100), y: top + r + 20 + Math.random() * Math.max(1, bottom - top - 2 * r - 40), color: this.balloons.length % 4, vx: (Math.random() - 0.5) * 2 * this.p.drift, wob: Math.random() * 6 };
      if (this.balloons.every((q) => Math.hypot(q.x - b.x, q.y - b.y) > 2.3 * r)) this.balloons.push(b);
    }
    this.round++;
  }

  update(dt, ball) {
    const { env, fx } = this;
    const { w } = env.field;
    this.time += dt;
    fx.update(dt);
    for (const b of this.balloons) {
      b.x += b.vx * env.ramp * dt;
      if (b.x < this.p.r + 30 || b.x > w - this.p.r - 30) b.vx = -b.vx;
    }
    const ev = this.watch.update(dt, ball);
    if (ev?.type === 'start') this.pops = 0;
    const seg = this.watch.seg;
    const from = this.watch.flight?.from ?? ev?.from;
    if (seg && from) {
      const r = this.p.r * ease(from) + BALL_RADIUS * 0.6;
      for (const b of this.balloons.filter((q) => segDist(q, seg.a, seg.b) < r)) {
        this.balloons.splice(this.balloons.indexOf(b), 1);
        this.pops = (this.pops ?? 0) + 1;
        const points = env.combo(8, 7);
        env.sound.pop(Math.min(5, this.pops));
        fx.burst(b.x, b.y, env.palette[b.color], 24);
        const at = above(env, b.x, b.y, 70);
        fx.text(at.x, at.y, `+${points}`, env.palette[b.color], 40);
      }
      if (!this.balloons.length) {
        const points = env.combo(25, 7);
        fx.text(w / 2, sides(env.field).mid, `Abgeräumt! +${points}`, '#fff', 56);
        fx.flash(0.25);
        env.say('Alles abgeräumt!');
        this.fill();
      }
    }
    if (ev?.type === 'arrive' && !this.pops) fx.text(ev.x, ev.to === 'links' ? ev.y + 90 : ev.y - 90, 'Nichts getroffen', '#fff', 32);
    if (ev?.type === 'stuck') { const at = above(env, ev.x, ev.y, 60); fx.text(at.x, at.y, 'Liegen geblieben – holen!', '#fff', 34); }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const T = this.time;
    const side = this.watch.flight?.from ?? this.watch.side;
    drawSides(ctx, field, T, side);
    const r = this.p.r * ease(side);
    for (const b of this.balloons) {
      const y = b.y + Math.sin(T * 1.6 + b.wob) * 6;
      const c = env.palette[b.color];
      upright(ctx, env, b.x, y, () => {
        // Schnur
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, r); ctx.quadraticCurveTo(10, r * 1.4, -4, r * 1.7); ctx.stroke();
        // Ballon mit Glanz
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.88, r, 0, 0, Math.PI * 2);
        ctx.fillStyle = c; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.16, r * 0.26, -0.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
      });
    }
    if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, 90);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'pairballons',
  pair: true,
  hint: 'Spielt euch den Ball zu und trefft dabei die Ballons in der Mitte – räumt alles ab!',
  name: 'Mitte abräumen',
  duration: 90,
  scale: [0.3, 0.4, 0.7],
  medals: [[210, 440, 620], [230, 580, 810], [270, 660, 1050]],
  icon: pairIcon((ctx, r) => {
    for (const [x, y] of [[-0.25, -0.05], [0.22, 0.08]]) { ctx.beginPath(); ctx.ellipse(r * x, r * y, r * 0.15, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.45); ctx.lineTo(r * 0.4, -r * 0.45); ctx.stroke();
  }),
  create: sideways(Balloons),
};

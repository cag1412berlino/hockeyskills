// Zu zweit – „Wächter“: In der Mitte laufen Wächter hin und her. Der Pass muss an ihnen vorbei zum
// Partner kommen, ohne einen zu berühren. Auf höheren Stufen sind es mehr, und sie werden schneller.
import { Fx } from './common.js';
import { BALL_RADIUS } from '../engine.js';
import { PassWatch, drawSides, drawTurn, ease, sides, segDist, pairIcon, sideways, above } from './pair.js';

const LEVELS = {
  1: { n: 2, r: 46, speed: 130 },
  2: { n: 3, r: 48, speed: 170 },
  3: { n: 4, r: 50, speed: 215 },
};

class Guards {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new PassWatch(env.field);
    const { top, bottom } = sides(env.field);
    const { w } = env.field;
    this.guards = Array.from({ length: this.p.n }, (_, i) => ({
      x: 80 + Math.random() * (w - 160),
      y: top + ((bottom - top) * (i + 1)) / (this.p.n + 1),
      dir: Math.random() < 0.5 ? -1 : 1,
      speed: this.p.speed * (0.8 + Math.random() * 0.4),
      flash: 0,
    }));
    this.caught = false;
  }

  radius(side) {
    return this.p.r / ease(side);
  }

  update(dt, ball) {
    const { env, fx } = this;
    const { w } = env.field;
    this.time += dt;
    fx.update(dt);
    for (const g of this.guards) {
      g.flash = Math.max(0, g.flash - dt * 2);
      g.x += g.dir * g.speed * env.ramp * dt;
      if (g.x < 60) { g.x = 60; g.dir = 1; }
      if (g.x > w - 60) { g.x = w - 60; g.dir = -1; }
    }
    const ev = this.watch.update(dt, ball);
    if (ev?.type === 'start') this.caught = false;
    const f = this.watch.flight;
    const seg = this.watch.seg;
    if (seg && (f || ev?.type === 'arrive') && !this.caught) {
      const r = this.radius(f?.from ?? ev?.from) + BALL_RADIUS * 0.7;
      const g = this.guards.find((q) => segDist(q, seg.a, seg.b) < r);
      if (g) {
        this.caught = true;
        g.flash = 1;
        env.miss();
        env.sound.bad();
        const at = above(env, g.x, g.y, 80);
        fx.text(at.x, at.y, 'Erwischt!', '#fff', 40);
      }
    }
    if (ev?.type === 'arrive' && !this.caught) {
      const points = env.combo(12, 6);
      env.sound.pop(Math.min(5, env.mult));
      fx.ring(ev.x, ev.y, env.palette[1], 110);
      fx.text(ev.x, ev.to === 'links' ? ev.y + 90 : ev.y - 90, `Vorbei! +${points}`, env.palette[1], 40);
    } else if (ev?.type === 'stuck') {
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
    const r = this.radius(side);
    for (const g of this.guards) {
      ctx.save();
      ctx.translate(g.x, g.y);
      if (env.rotated) ctx.rotate(Math.PI / 2); // aufrecht, auch im gedrehten Feld
      const look = env.rotated ? 0 : g.dir; // gedreht laufen sie auf und ab: Augen geradeaus
      // Körper
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = g.flash > 0 ? '#ffffff' : env.palette[0];
      ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      // Augen schauen in Laufrichtung
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.arc(sx * r * 0.32, -r * 0.18, r * 0.2, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.beginPath(); ctx.arc(sx * r * 0.32 + look * r * 0.08, -r * 0.16 - (env.rotated ? g.dir * r * 0.06 : 0), r * 0.1, 0, Math.PI * 2); ctx.fillStyle = '#1b2140'; ctx.fill();
      }
      // ausgestreckte Arme
      ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-r, r * 0.1); ctx.lineTo(-r * 1.35, -r * 0.2); ctx.moveTo(r, r * 0.1); ctx.lineTo(r * 1.35, -r * 0.2); ctx.stroke();
      ctx.restore();
    }
    if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, 90);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'pairwaechter',
  pair: true,
  hint: 'Spielt euch den Ball zu – an den Wächtern in der Mitte vorbei, ohne einen zu berühren!',
  name: 'Wächter',
  duration: 90,
  scale: [1.75, 2.25, 3.25],
  medals: [[130, 500, 1250], [180, 470, 1180], [220, 700, 1330]],
  icon: pairIcon((ctx, r) => {
    ctx.beginPath(); ctx.arc(-r * 0.2, 0, r * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.25, r * 0.5); ctx.lineTo(r * 0.22, -r * 0.5); ctx.stroke();
  }),
  create: sideways(Guards),
};

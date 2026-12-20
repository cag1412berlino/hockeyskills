// Über Bande – "Annehmen und Stoppen": Von hinter der Passlinie an die Bande spielen. Nach dem
// Abprall erscheint ein Stoppkreis dort, wo der Ball zurückkommt – den Ball darin ruhig hinlegen.
// Mit jeder Stufe wird der Kreis kleiner und die Zeit knapper.
import { BALL_RADIUS } from '../engine.js';
import { Fx, Rest } from './common.js';
import { BankWatch, drawBoard, drawPassLine, drawZone, mirror, PASS_Y, bankIcon } from './bank.js';

const LEVELS = {
  1: { r: 140, time: 4, hold: 0.6 },
  2: { r: 125, time: 3.8, hold: 0.7 },
  3: { r: 105, time: 3.3, hold: 0.8 },
};

class BankStop {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.rest = new Rest(this.p.hold, 22);
    this.circle = null;
  }

  update(dt, ball) {
    const { env, fx, p } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (hit && !this.circle) {
      if (hit.from.y < PASS_Y - 40) { fx.text(hit.x, 150, 'Von hinter der Linie!', '#fff', 40); return; }
      const m = mirror(hit.from, hit.x);
      const { field } = env;
      const r = p.r * (1 - 0.05 * env.stage);
      this.circle = { x: Math.max(r + 20, Math.min(field.w - r - 20, m.x)), y: Math.max(PASS_Y + r * 0.5, Math.min(field.h - r - 20, m.y)), r, left: p.time / env.ramp, at: this.time };
      this.circle.total = this.circle.left;
      this.rest.reset();
      env.sound.blip();
    }
    const c = this.circle;
    if (!c) return;
    c.left -= dt;
    const inside = ball.visible && Math.hypot(ball.x - c.x, ball.y - c.y) < c.r - BALL_RADIUS * 0.3;
    if (!inside) this.rest.reset();
    else if (this.rest.update(dt, ball)) {
      const points = env.combo(15, 5, { par: 2.4 + p.hold, took: this.time - c.at + 1.2 });
      env.sound.power();
      fx.ring(c.x, c.y, env.palette[1], c.r * 1.5);
      fx.text(c.x, c.y - 60, `Gestoppt! +${points}`, env.palette[1], 54);
      this.circle = null;
      return;
    }
    if (c.left <= 0) {
      env.miss();
      env.sound.bad();
      fx.text(c.x, c.y - 60, 'Nicht gestoppt', '#fff', 42);
      this.circle = null;
    }
  }

  draw(ctx) {
    const { env, circle: c } = this;
    const { field } = env;
    drawBoard(ctx, field, this.time);
    drawPassLine(ctx, field, this.time);
    if (c) {
      drawZone(ctx, c, env.palette[1], this.time, 'Stopp');
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0, c.left / c.total) * Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.stroke();
      if (this.rest.progress > 0.05 && this.rest.anchor) {
        ctx.beginPath();
        ctx.arc(this.rest.anchor.x, this.rest.anchor.y, BALL_RADIUS + 24, -Math.PI / 2, -Math.PI / 2 + this.rest.progress * Math.PI * 2);
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
      }
    }
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandstopp',
  board: true,
  hint: 'An die Bande spielen – und den Ball im Kreis ruhig stoppen!',
  name: 'Annehmen und Stoppen',
  duration: 60,
  scale: 4,
  medals: [[70, 380, 950], [70, 290, 720], [50, 160, 400]],
  icon: bankIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.4); ctx.lineTo(0, -r * 0.42); ctx.lineTo(r * 0.25, r * 0.2); ctx.stroke();
    ctx.setLineDash([r * 0.08, r * 0.06]);
    ctx.beginPath(); ctx.arc(r * 0.28, r * 0.3, r * 0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }),
  create: (env) => new BankStop(env),
};

// Zu zweit – „Wandertor“: In der Mitte wandert ein Tor hin und her. Jeder Pass zum Partner muss
// hindurch. Mit der Zeit wird das Tor schmaler und wandert schneller.
import { Fx } from './common.js';
import { PassWatch, drawSides, drawTurn, ease, sides, pairIcon, sideways, above } from './pair.js';

const LEVELS = {
  1: { w: 380, speed: 0.35 },
  2: { w: 310, speed: 0.5 },
  3: { w: 250, speed: 0.65 },
};

class WanderGate {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.phase = Math.random() * Math.PI * 2;
    this.fx = new Fx();
    this.watch = new PassWatch(env.field);
    this.gx = env.field.w / 2;
    this.count = 0;
  }

  /** Halbe Torbreite für einen Pass von dieser Seite. */
  half(side) {
    return (this.p.w * (1 - 0.07 * this.env.stage) * ease(side)) / 2;
  }

  update(dt, ball) {
    const { env, fx } = this;
    const { w } = env.field;
    this.time += dt;
    fx.update(dt);
    this.phase += dt * this.p.speed * env.ramp;
    const amp = Math.max(0, w / 2 - this.p.w / 2 - 120); // nicht unter die Punkteanzeige
    this.gx = w / 2 + amp * Math.sin(this.phase);
    const ev = this.watch.update(dt, ball);
    if (!ev) return;
    const { mid } = sides(env.field);
    if (ev.type === 'cross') {
      if (Math.abs(ev.x - this.gx) < this.half(ev.from)) {
        this.count++;
        const points = env.combo(10, 6);
        env.sound.pop(Math.min(5, env.mult));
        fx.ring(ev.x, mid, env.palette[1], 120);
        const at = above(env, ev.x, mid, 110);
        fx.text(at.x, at.y, `Durchs Tor! +${points}`, env.palette[1], 40);
      } else {
        env.miss();
        env.sound.bad();
        const at = above(env, ev.x, mid, 110);
        fx.text(at.x, at.y, 'Am Tor vorbei', '#fff', 38);
      }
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
    const half = this.half(side);
    const c = env.palette[1];
    // Tor: zwei Pfosten und ein gestrichelter Durchgang
    ctx.save();
    ctx.fillStyle = c;
    for (const x of [this.gx - half, this.gx + half]) {
      ctx.beginPath(); ctx.roundRect(x - 12, mid - 70, 24, 140, 12); ctx.fill();
    }
    ctx.setLineDash([14, 12]);
    ctx.lineDashOffset = -T * 30;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.moveTo(this.gx - half + 14, mid); ctx.lineTo(this.gx + half - 14, mid); ctx.stroke();
    ctx.restore();
    if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, this.gx);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'pairtor',
  pair: true,
  hint: 'Spielt euch den Ball zu – jeder Pass muss durch das wandernde Tor in der Mitte!',
  name: 'Wandertor',
  duration: 90,
  scale: [0.55, 1.1, 3.25],
  medals: [[150, 440, 630], [150, 540, 960], [180, 700, 1200]],
  icon: pairIcon((ctx, r) => {
    ctx.fillRect(-r * 0.36, -r * 0.16, r * 0.09, r * 0.32);
    ctx.fillRect(r * 0.27, -r * 0.16, r * 0.09, r * 0.32);
    ctx.beginPath(); ctx.moveTo(-r * 0.05, r * 0.5); ctx.lineTo(r * 0.05, -r * 0.5); ctx.stroke();
  }),
  create: sideways(WanderGate),
};

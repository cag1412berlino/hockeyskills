// Zu zweit – „Landefeld“: Auf der Seite des Partners leuchtet ein Kreis. Dorthin muss der Pass rollen,
// und der Partner nimmt ihn genau darin an. Dann leuchtet ein neuer Kreis auf der anderen Seite.
import { Fx } from './common.js';
import { drawZone } from './bank.js';
import { PassWatch, Hold, drawSides, drawTurn, ease, other, homeY, pairIcon, sideways, above } from './pair.js';

const LEVELS = {
  1: { r: 115, time: 3 },
  2: { r: 92, time: 2.5 },
  3: { r: 74, time: 2 },
};

class LandingZone {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new PassWatch(env.field);
    this.hold = new Hold();
    this.zone = null;   // Ziel auf der Seite des Partners
    this.left = 0;      // Zeit für die Annahme, sobald der Ball drüben ist
  }

  /** Neues Ziel auf der anderen Seite als der, auf der der Ball liegt. */
  place(ballSide) {
    const { w } = this.env.field;
    const side = other(ballSide);
    const r = this.p.r * ease(ballSide) * (1 - 0.05 * this.env.stage);
    const x0 = this.zone?.x ?? w / 2;
    let x;
    do x = r + 60 + Math.random() * (w - 2 * r - 120); while (Math.abs(x - x0) < w * 0.15 && w > 600);
    this.zone = { x, y: homeY(this.env.field, side), r, side, from: ballSide };
    this.left = 0;
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const ev = this.watch.update(dt, ball);
    if (ev?.type === 'arrive' && this.zone) {
      if (ev.to === this.zone.side) this.left = this.p.time * ease(ev.to) / Math.max(1, env.ramp * 0.9);
    } else if (ev?.type === 'stuck') {
      env.miss();
      const at = above(env, ev.x, ev.y, 60);
      fx.text(at.x, at.y, 'Zu kurz – holen!', '#fff', 34);
    }
    // Ziel immer auf der Gegenseite des Balls (sobald er auf einer Seite liegt und nicht gerade angenommen wird)
    const side = this.watch.side;
    if (!this.watch.flying && side && !(this.left > 0) && (!this.zone || this.zone.side === side)) this.place(side);
    if (this.left > 0) {
      this.left -= dt;
      if (this.hold.update(dt, ball, this.zone)) {
        const points = env.combo(14, 8);
        env.sound.pop(Math.min(5, env.mult));
        fx.ring(this.zone.x, this.zone.y, env.palette[1], this.zone.r * 1.6);
        fx.text(this.zone.x, this.zone.side === 'links' ? this.zone.y + this.zone.r + 50 : this.zone.y - this.zone.r - 40, `Gelandet! +${points}`, env.palette[1], 40);
        this.left = 0;
        this.hold.reset();
        this.place(this.zone.side);
      } else if (this.left <= 0) {
        env.miss();
        env.sound.bad();
        fx.text(this.zone.x, this.zone.side === 'links' ? this.zone.y + this.zone.r + 50 : this.zone.y - this.zone.r - 40, 'Nicht im Feld', '#fff', 36);
        this.left = 0;
        this.hold.reset();
        this.place(this.zone.side);
      }
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const T = this.time;
    drawSides(ctx, field, T, this.watch.flight?.from ?? this.watch.side);
    const z = this.zone;
    if (z) {
      drawZone(ctx, { ...z, r: z.r * (1 + 0.05 * Math.sin(T * 5)) }, env.palette[1], T, '', 1);
      ctx.beginPath(); ctx.arc(z.x, z.y, 10, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
      if (this.left > 0) {
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0, this.left / this.p.time) * Math.PI * 2);
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.stroke();
      }
    }
    if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, z?.x ?? field.w / 2);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'pairlande',
  pair: true,
  hint: 'Spielt den Ball genau in den leuchtenden Kreis beim Partner – und dort annehmen!',
  name: 'Landefeld',
  duration: 90,
  scale: [1.2, 1.95, 2.5],
  medals: [[120, 430, 1080], [170, 640, 1600], [190, 600, 1500]],
  icon: pairIcon((ctx, r) => {
    ctx.beginPath(); ctx.arc(r * 0.2, -r * 0.3, r * 0.17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.42); ctx.lineTo(r * 0.12, -r * 0.18); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.3, r * 0.42, r * 0.08, 0, Math.PI * 2); ctx.fill();
  }),
  create: sideways(LandingZone),
};

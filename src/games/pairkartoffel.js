// Zu zweit – „Heiße Kartoffel“: Der Ball ist eine heiße Kartoffel. Bevor die Zündschnur abgebrannt
// ist, muss er drüben beim Partner sein – und nach jedem Pass brennt sie ein bisschen schneller.
// Brennt sie ab: Bumm – ein Herz ist weg.
import { Fx } from './common.js';
import { PassWatch, drawSides, drawTurn, ease, sides, pairIcon, sideways, upright } from './pair.js';

const LEVELS = {
  1: { fuse: 6, min: 3.2 },
  2: { fuse: 5, min: 2.6 },
  3: { fuse: 4, min: 2 },
};

class HotPotato {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new PassWatch(env.field);
    this.passes = 0;
    this.full = 0;
    this.left = 0;
    this.side = null;
  }

  light(side) {
    this.side = side;
    this.full = Math.max(this.p.min, this.p.fuse * 0.95 ** this.passes / this.env.ramp) * ease(side);
    this.left = this.full;
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const ev = this.watch.update(dt, ball);
    // die Schnur brennt, sobald der Ball auf einer Seite liegt
    if (!this.side && this.watch.side) this.light(this.watch.side);
    if (ev?.type === 'arrive') {
      this.passes++;
      const points = env.combo(8 + Math.min(this.passes, 10), 9);
      env.sound.pop(Math.min(5, env.mult));
      fx.text(ev.x, ev.to === 'links' ? ev.y + 90 : ev.y - 90, `Gerettet! +${points}`, env.palette[1], 40);
      this.light(ev.to);
      return;
    }
    if (!this.side) return;
    this.left -= dt;
    if (this.left <= 0) {
      const x = ball.visible ? ball.x : env.field.w / 2, y = ball.visible ? ball.y : sides(env.field).mid;
      env.sound.bad();
      env.shake(16);
      fx.burst(x, y, '#ffffff', 40);
      fx.flash(0.3);
      fx.text(x, Math.min(env.field.h - 120, Math.max(120, y)), 'Bumm!', '#fff', 64);
      env.miss();
      env.loseLife();
      this.passes = Math.max(0, this.passes - 3); // danach wieder etwas mehr Zeit
      this.side = null; // die Schnur wird gleich neu angezündet
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const T = this.time;
    drawSides(ctx, field, T, this.watch.flight?.from ?? this.watch.side);
    const { mid } = sides(field);
    // Zündschnur quer über die Mitte, brennt von außen nach innen
    if (this.side) {
      const k = Math.max(0, this.left / this.full);
      const half = (field.w / 2 - 80) * k;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath(); ctx.moveTo(80, mid); ctx.lineTo(field.w - 80, mid); ctx.stroke();
      ctx.strokeStyle = k < 0.3 ? env.palette[0] : '#ffffff';
      ctx.beginPath(); ctx.moveTo(field.w / 2 - half, mid); ctx.lineTo(field.w / 2 + half, mid); ctx.stroke();
      // Funken an beiden Enden
      for (const x of [field.w / 2 - half, field.w / 2 + half]) {
        for (let i = 0; i < 5; i++) {
          const a = T * 9 + i * 1.3, d = 8 + ((T * 60 + i * 7) % 16);
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, mid + Math.sin(a) * d, 3, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 ? env.palette[1] : '#ffffff'; ctx.fill();
        }
      }
      ctx.restore();
      // Kartoffel in der Mitte, zittert, je knapper es wird
      const shake = (1 - k) * 6;
      const px = field.w / 2 + Math.sin(T * 40) * shake, py = mid - 70;
      upright(ctx, env, px, py, () => {
        ctx.beginPath(); ctx.ellipse(0, 0, 46, 34, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = k < 0.3 ? env.palette[0] : 'hsl(32 55% 55%)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        ctx.fillStyle = '#1b2140';
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 14, -6, 5, 0, Math.PI * 2); ctx.fill(); }
        ctx.beginPath(); ctx.arc(0, 10, 9, 0, Math.PI, k > 0.3); ctx.lineWidth = 3; ctx.strokeStyle = '#1b2140'; ctx.stroke();
      });
    }
    if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, 90);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'pairkartoffel',
  pair: true,
  hint: 'Heiße Kartoffel! Spielt den Ball rüber, bevor die Zündschnur abgebrannt ist!',
  name: 'Heiße Kartoffel',
  duration: 90,
  lives: 3,
  scale: [1.05, 1.5, 2.4],
  medals: [[140, 460, 1150], [170, 580, 1130], [250, 620, 1330]],
  icon: pairIcon((ctx, r) => {
    ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 0.26, r * 0.19, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.1); ctx.quadraticCurveTo(r * 0.35, -r * 0.35, r * 0.25, -r * 0.45); ctx.stroke();
  }),
  create: sideways(HotPotato),
};

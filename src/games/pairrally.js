// Zu zweit – „Ballwechsel“: Wie viele Pässe schafft ihr am Stück? Jeder Pass zählt, wenn er drüben
// ankommt und angenommen wird. Wer den Ball hat, muss ihn rechtzeitig weiterspielen – mit der Zeit
// bleibt dafür immer weniger.
import { Fx } from './common.js';
import { text } from '../ui.js';
import { rainbow } from './spectacle.js';
import { PassWatch, Hold, drawSides, drawTurn, ease, sides, pairIcon, sideways, above } from './pair.js';

const LEVELS = {
  1: { turn: 6, min: 3.5 },
  2: { turn: 5, min: 2.8 },
  3: { turn: 4, min: 2.2 },
};

class Rally {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new PassWatch(env.field);
    this.hold = new Hold();
    this.count = 0;
    this.best = 0;
    this.state = 'free'; // free: noch nicht begonnen · catch: drüben annehmen · turn: weiterspielen
    this.left = 0;
  }

  /** Zeit zum Weiterspielen: wird mit jedem Pass knapper. */
  limit(side) {
    return Math.max(this.p.min, this.p.turn * 0.96 ** this.count / this.env.ramp) * ease(side);
  }

  broken(str) {
    const { env, fx } = this;
    if (this.count >= 3) fx.text(env.field.w / 2, sides(env.field).mid, `${this.count} am Stück!`, '#fff', 54);
    else fx.text(env.field.w / 2, sides(env.field).mid, str, '#fff', 40);
    if (this.count) { env.miss(); env.sound.bad(); }
    this.count = 0;
    this.state = 'free';
    this.left = 0;
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const ev = this.watch.update(dt, ball);
    if (ev?.type === 'stuck') { this.broken('Liegen geblieben – neu anfangen'); return; }
    if (ev?.type === 'arrive') { this.state = 'catch'; this.hold.reset(); this.side = ev.to; this.left = 3 * ease(ev.to); return; }
    if (ev?.type === 'start' && this.state === 'turn') { this.state = 'fly'; return; }
    // direkt weitergespielt (ohne anzuhalten) zählt auch als angenommen
    const direct = ev?.type === 'start' && this.state === 'catch';
    if (this.state === 'catch') {
      this.left -= dt;
      if (direct || this.hold.update(dt, ball, null)) {
        this.count++;
        this.best = Math.max(this.best, this.count);
        const points = env.combo(6 + Math.min(this.count, 12), 9);
        env.sound.pop(Math.min(5, 1 + Math.floor(this.count / 3)));
        fx.text(ball.x, this.side === 'links' ? ball.y + 90 : ball.y - 90, `${this.count}  +${points}`, rainbow(this.count), 44);
        if (this.count % 10 === 0) env.say(`${this.count} am Stück!`);
        this.state = direct ? 'fly' : 'turn';
        this.left = this.limit(this.side);
      } else if (this.left <= 0) this.broken('Nicht angenommen');
    } else if (this.state === 'turn' && !this.watch.flying) {
      this.left -= dt;
      if (this.left <= 0) this.broken('Zu lange gewartet');
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const T = this.time;
    drawSides(ctx, field, T, this.watch.flight?.from ?? this.watch.side);
    const { mid } = sides(field);
    const big = above(env, field.w / 2, mid, 10), small = above(env, field.w / 2, mid, -70);
    text(ctx, this.count, big.x, big.y, 110, rainbow(this.count), 'center', 12, 600);
    text(ctx, this.best > this.count ? `Pässe am Stück · Rekord ${this.best}` : 'Pässe am Stück', small.x, small.y, 24, 'rgba(255,255,255,0.65)', 'center', 0, 500);
    // Zeit zum Weiterspielen als Balken auf der Seite des Balls
    if (this.state === 'turn' && this.side) {
      const k = Math.max(0, this.left / this.limit(this.side));
      const y = this.side === 'links' ? 14 : field.h - 26;
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(field.w * 0.2, y, field.w * 0.6, 12);
      ctx.fillStyle = k < 0.3 ? env.palette[0] : '#ffffff';
      ctx.fillRect(field.w * 0.2, y, field.w * 0.6 * k, 12);
    }
    if (!this.watch.flying) drawTurn(ctx, field, this.watch.side, T, 90);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'pairrally',
  pair: true,
  hint: 'Wie viele Pässe schafft ihr am Stück? Annehmen und schnell zurückspielen!',
  name: 'Ballwechsel',
  duration: 90,
  scale: [1.1, 1.1, 1.45],
  medals: [[130, 430, 1080], [150, 390, 980], [160, 620, 1550]],
  icon: pairIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(-r * 0.15, r * 0.45); ctx.lineTo(-r * 0.15, -r * 0.45); ctx.lineTo(-r * 0.27, -r * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.15, -r * 0.45); ctx.lineTo(r * 0.15, r * 0.45); ctx.lineTo(r * 0.27, r * 0.3); ctx.stroke();
  }),
  create: sideways(Rally),
};

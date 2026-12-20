// Über Bande – "Billard": Aus dem Startfeld schräg an die Bande spielen, sodass der Ball im Zielfeld
// auf der anderen Seite ankommt – Einfallswinkel gleich Ausfallswinkel. Auf "Leicht" zeigt eine
// Linie den Weg, auf "Mittel" nur den Punkt an der Bande, auf "Schwer" gar nichts.
import { Fx } from './common.js';
import { text } from '../ui.js';
import { BankWatch, boardRange, drawBoard, drawZone, bankIcon } from './bank.js';

const LEVELS = {
  1: { r: 130, guide: 2, time: 4.5 },
  2: { r: 100, guide: 1, time: 4 },
  3: { r: 80, guide: 0, time: 3.5 },
};

class BankAngle {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.state = 'aim';
    this.layout();
  }

  layout() {
    const { field, stage } = this.env;
    const b = boardRange(field);
    const r = this.p.r * (1 - 0.06 * stage);
    const span = Math.min(b.w * 0.42, 700);
    const cx = (b.x0 + b.x1) / 2;
    const sx = cx - this.dir * span * (0.6 + Math.random() * 0.4);
    const tx = cx + this.dir * span * (0.6 + Math.random() * 0.4);
    const clampX = (x) => Math.max(r + 30, Math.min(field.w - r - 30, x));
    this.start = { x: clampX(sx), y: 680 + Math.random() * 180, r: 100 };
    this.target = { x: clampX(tx), y: 640 + Math.random() * 220, r };
  }

  /** Wo der Ball die Bande treffen muss (Spiegelung des Ziels an der Bande). */
  bankPoint() {
    const s = this.start, t = this.target;
    const k = s.y / (s.y + t.y);
    return { x: s.x + (t.x - s.x) * k, y: 12 };
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (this.state === 'aim') {
      if (!hit) return;
      if (Math.hypot(hit.from.x - this.start.x, hit.from.y - this.start.y) > this.start.r * 1.8 + 160) {
        fx.text(hit.x, 150, 'Aus dem Startfeld spielen!', '#fff', 38);
        return;
      }
      this.state = 'fly';
      this.left = this.p.time / env.ramp;
      return;
    }
    this.left -= dt;
    const t = this.target;
    if (ball.visible && Math.hypot(ball.x - t.x, ball.y - t.y) < t.r) {
      const points = env.combo(20, 8, { par: 4 });
      env.sound.power();
      fx.burst(t.x, t.y, env.palette[1], 24);
      fx.text(t.x, t.y - 60, `Volltreffer! +${points}`, env.palette[1], 54);
      this.next();
      return;
    }
    if (this.left <= 0) {
      env.miss();
      env.sound.bad();
      fx.text(t.x, t.y - 60, 'Daneben', '#fff', 42);
      this.state = 'aim';
    }
  }

  next() {
    this.dir = -this.dir;
    this.state = 'aim';
    this.layout();
  }

  draw(ctx) {
    const { env, start: s, target: t } = this;
    const { field } = env;
    const [c0, c1] = env.palette;
    drawBoard(ctx, field, this.time);
    drawZone(ctx, s, c0, this.time, 'Start', this.state === 'aim' ? 1 : 0.4);
    drawZone(ctx, t, c1, this.time, 'Ziel');
    const p = this.bankPoint();
    if (this.p.guide >= 1) {
      ctx.save();
      ctx.beginPath(); ctx.arc(p.x, 24, 14, 0, Math.PI * 2); ctx.fillStyle = c1; ctx.fill();
      if (this.p.guide >= 2) {
        ctx.setLineDash([6, 16]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(p.x, 24); ctx.lineTo(t.x, t.y); ctx.stroke();
      }
      ctx.restore();
    } else {
      text(ctx, 'Einfallswinkel = Ausfallswinkel', field.w / 2, 150, 22, 'rgba(255,255,255,0.5)', 'center', 0, 500);
    }
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandwinkel',
  board: true,
  hint: 'Schräg an die Bande – der Ball soll im Zielfeld auf der anderen Seite landen!',
  name: 'Billard',
  duration: 60,
  scale: [1.7, 3, 4],
  medals: [[70, 320, 800], [50, 460, 1150], [80, 510, 1280]],
  icon: bankIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.4); ctx.lineTo(r * 0.05, -r * 0.42); ctx.lineTo(r * 0.45, r * 0.15); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.45, r * 0.22, r * 0.14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.45, r * 0.45, r * 0.08, 0, Math.PI * 2); ctx.fill();
  }),
  create: (env) => new BankAngle(env),
};

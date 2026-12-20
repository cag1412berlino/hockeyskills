// Über Bande – "Bandenfelder": Die Bande ist in nummerierte Felder geteilt. Die App ruft eine Nummer –
// genau dieses Feld treffen. Auf "Leicht" drei Felder, auf "Mittel" vier, auf "Schwer" fünf; mit
// jeder Stufe bleibt weniger Zeit.
import { Fx } from './common.js';
import { text } from '../ui.js';
import { BankWatch, boardRange, drawBoard, drawPassLine, PASS_Y, bankIcon } from './bank.js';
import { rainbow } from './spectacle.js';

const LEVELS = { 1: { n: 3, time: 7 }, 2: { n: 4, time: 6 }, 3: { n: 5, time: 5 } };
const WORDS = ['Eins', 'Zwei', 'Drei', 'Vier', 'Fünf'];

class BankFields {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.call = -1;
    this.next();
  }

  fields() {
    const b = boardRange(this.env.field);
    const w = b.w / this.p.n;
    return Array.from({ length: this.p.n }, (_, i) => ({ x0: b.x0 + i * w, x1: b.x0 + (i + 1) * w, cx: b.x0 + (i + 0.5) * w }));
  }

  next() {
    let k;
    do { k = Math.floor(Math.random() * this.p.n); } while (k === this.call);
    this.call = k;
    this.left = this.p.time / this.env.ramp;
    this.env.say(WORDS[k]);
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    this.left -= dt;
    if (this.left <= 0) {
      env.miss();
      fx.text(env.field.w / 2, 200, 'Zu langsam', '#fff', 40);
      this.next();
      return;
    }
    const hit = this.watch.update(dt, ball);
    if (!hit) return;
    if (hit.from.y < PASS_Y - 40) { fx.text(hit.x, 150, 'Von hinter der Linie!', '#fff', 40); return; }
    const f = this.fields();
    const k = f.findIndex((q) => hit.x >= q.x0 && hit.x <= q.x1);
    if (k === this.call) {
      const points = env.combo(15, 7, { par: 3.5 });
      env.sound.power();
      fx.burst(f[k].cx, 50, rainbow(k), 24);
      fx.text(f[k].cx, 160, `Feld ${k + 1}! +${points}`, rainbow(k), 54);
      this.next();
    } else {
      env.miss();
      env.sound.bad();
      fx.text(hit.x, 160, k < 0 ? 'Neben der Bande' : `Das war ${k + 1}`, '#fff', 44);
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    drawBoard(ctx, field, this.time);
    drawPassLine(ctx, field, this.time);
    this.fields().forEach((q, i) => {
      const on = i === this.call;
      ctx.save();
      ctx.globalAlpha = on ? 0.45 + 0.15 * Math.sin(this.time * 8) : 0.12;
      ctx.fillStyle = rainbow(i);
      ctx.fillRect(q.x0 + 4, 0, q.x1 - q.x0 - 8, 110);
      ctx.restore();
      text(ctx, i + 1, q.cx, 64, on ? 70 : 44, on ? '#fff' : 'rgba(255,255,255,0.5)', 'center', on ? 12 : 0, 600);
    });
    const c = this.fields()[this.call];
    text(ctx, `Feld ${this.call + 1}!`, field.w / 2, 430, 72, rainbow(this.call), 'center', 12, 600);
    ctx.beginPath();
    ctx.moveTo(c.x0 + 10, 118);
    ctx.lineTo(c.x0 + 10 + (c.x1 - c.x0 - 20) * Math.max(0, this.left / (this.p.time / env.ramp)), 118);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandfelder',
  board: true,
  hint: 'Die App ruft eine Nummer – genau dieses Feld an der Bande treffen!',
  name: 'Bandenfelder',
  duration: 60,
  scale: [2.15, 2.25, 4],
  medals: [[230, 460, 640], [170, 360, 520], [310, 510, 830]],
  icon: bankIcon((ctx, r) => {
    ctx.font = `600 ${r * 0.32}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [-0.38, 0, 0.38].forEach((x, i) => ctx.fillText(String(i + 1), r * x, -r * 0.25));
    ctx.beginPath(); ctx.moveTo(0, r * 0.45); ctx.lineTo(r * 0.38, -r * 0.05); ctx.stroke();
  }),
  create: (env) => new BankFields(env),
};

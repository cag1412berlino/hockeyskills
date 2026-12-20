// Über Bande – "Passhärte": Die App misst das Tempo jedes Passes an die Bande (in km/h, aus der
// eingestellten Feldhöhe). Runden wechseln: "Hart!" – je schneller, desto mehr Punkte – und
// "Gefühl!" – genau so hart wie verlangt (die Hälfte des eigenen härtesten Passes). Auf höheren
// Stufen muss das Gefühl genauer sein.
import { Fx } from './common.js';
import { text } from '../ui.js';
import { BankWatch, boardRange, drawBoard, drawPassLine, PASS_Y, bankIcon } from './bank.js';

const TOL = { 1: 0.25, 2: 0.15, 3: 0.09 }; // erlaubte Abweichung beim Gefühlspass
const ROUND = 4;                          // Pässe je Runde

const fmt = (v) => v.toFixed(1).replace('.', ',');

class BankPower {
  constructor(env) {
    this.env = env;
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.mode = 'hard';
    this.n = 0;
    this.best = 0;
    this.last = null;
  }

  get goal() { return this.best * 0.5; }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (!hit) return;
    const b = boardRange(env.field);
    if (hit.from.y < PASS_Y - 40) { fx.text(hit.x, 150, 'Von hinter der Linie!', '#fff', 40); return; }
    if (hit.x < b.x0 || hit.x > b.x1) { env.miss(); fx.text(hit.x, 150, 'Neben der Bande', '#fff', 40); return; }
    const v = hit.speed;
    this.last = v;
    if (this.mode === 'hard') {
      const record = v > this.best;
      this.best = Math.max(this.best, v);
      const points = env.combo(Math.max(1, Math.round(v * 1.2)), 6);
      env.sound.power();
      if (record) env.shake(10);
      fx.text(hit.x, 160, `${fmt(v)} km/h${record ? ' – Rekord!' : ''} +${points}`, env.palette[1], 52);
    } else {
      const off = Math.abs(v - this.goal) / Math.max(1, this.goal);
      if (off <= TOL[env.level]) {
        const points = env.combo(Math.round(12 + 14 * (1 - off / TOL[env.level])), 6);
        env.sound.power();
        fx.text(hit.x, 160, `${fmt(v)} km/h – genau richtig! +${points}`, env.palette[1], 50);
      } else {
        env.miss();
        env.sound.bad();
        fx.text(hit.x, 160, `${fmt(v)} km/h – zu ${v > this.goal ? 'hart' : 'weich'}`, '#fff', 46);
      }
    }
    if (++this.n % ROUND === 0 && this.best > 0) {
      this.mode = this.mode === 'hard' ? 'soft' : 'hard';
      env.say(this.mode === 'hard' ? 'Hart!' : 'Gefühl!');
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    drawBoard(ctx, field, this.time);
    drawPassLine(ctx, field, this.time);
    const hard = this.mode === 'hard';
    text(ctx, hard ? 'Hart!' : `Gefühl: ${fmt(this.goal)} km/h`, field.w / 2, 395, hard ? 64 : 50, env.palette[hard ? 0 : 1], 'center', 12, 600);
    if (this.last != null) text(ctx, `${fmt(this.last)} km/h`, field.w / 2, 455, 46, '#fff', 'center', 8, 600);
    if (this.best > 0) text(ctx, `Härtester Pass: ${fmt(this.best)} km/h`, field.w / 2, 498, 20, 'rgba(255,255,255,0.6)', 'center', 0, 500);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandhart',
  board: true,
  hint: 'Mal so hart wie möglich, mal mit Gefühl – die App misst jedes Tempo!',
  name: 'Passhärte',
  duration: 60,
  scale: [2.8, 3.7, 4],
  medals: [[300, 480, 670], [280, 610, 850], [280, 550, 790]],
  icon: bankIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(0, r * 0.45); ctx.lineTo(0, -r * 0.4); ctx.stroke();
    for (const y of [0.05, 0.22]) { ctx.beginPath(); ctx.moveTo(-r * 0.35, r * y); ctx.lineTo(-r * 0.12, r * y); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.2); ctx.lineTo(0, -r * 0.4); ctx.lineTo(r * 0.12, -r * 0.2); ctx.stroke();
  }),
  create: (env) => new BankPower(env),
};

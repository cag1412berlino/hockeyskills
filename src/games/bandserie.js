// Über Bande – "Bandenserie": So viele saubere Pässe an die Bande wie möglich – jeder von hinter der
// Passlinie, dazwischen den Ball annehmen. Je schneller Pass auf Pass folgt, desto mehr Punkte.
import { Fx } from './common.js';
import { text } from '../ui.js';
import { BankWatch, boardRange, drawBoard, drawPassLine, PASS_Y, bankIcon } from './bank.js';
import { rainbow } from './spectacle.js';

const PAR = { 1: 2.8, 2: 2.2, 3: 1.7 };

class BankSeries {
  constructor(env) {
    this.env = env;
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.count = 0;
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (!hit) return;
    const b = boardRange(env.field);
    if (hit.from.y < PASS_Y - 40) { fx.text(hit.x, 150, 'Hinter die Linie!', '#fff', 40); return; }
    if (hit.x < b.x0 || hit.x > b.x1) { env.miss(); fx.text(hit.x, 150, 'Neben der Bande', '#fff', 40); return; }
    this.count++;
    const points = env.combo(8, 4, { par: PAR[env.level] });
    env.sound.pop(Math.min(5, env.mult));
    fx.burst(hit.x, 40, rainbow(this.count), 14);
    fx.text(hit.x, 140, `+${points}`, rainbow(this.count), 44);
    if (this.count % 10 === 0) env.say('Klasse Pässe!');
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    drawBoard(ctx, field, this.time);
    drawPassLine(ctx, field, this.time);
    text(ctx, this.count, field.w / 2, 420, 100, rainbow(this.count), 'center', 12, 600);
    text(ctx, 'Pässe', field.w / 2, 485, 24, 'rgba(255,255,255,0.6)', 'center', 0, 500);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandserie',
  board: true,
  hint: 'So viele Pässe an die Bande wie möglich – immer von hinter der Linie!',
  name: 'Bandenserie',
  duration: 60,
  scale: [2.3, 3.5, 4],
  medals: [[180, 450, 930], [250, 590, 1250], [180, 440, 1100]],
  icon: bankIcon((ctx, r) => {
    for (const x of [-0.3, 0, 0.3]) { ctx.beginPath(); ctx.moveTo(r * x, r * 0.4); ctx.lineTo(r * x, -r * 0.4); ctx.stroke(); }
    ctx.font = `600 ${r * 0.35}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('×', 0, r * 0.62);
  }),
  create: (env) => new BankSeries(env),
};

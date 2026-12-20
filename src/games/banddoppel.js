// Über Bande – "Doppelpass": Das nächste Annahmefeld leuchtet schon, bevor man passt – aber woanders.
// Also: von hinter der Passlinie an die Bande spielen, sofort loslaufen und den Ball im neuen Feld
// annehmen. Mit jeder Stufe liegen die Felder weiter auseinander und die Zeit wird knapper.
import { Fx } from './common.js';
import { BankWatch, Receive, drawBoard, drawPassLine, drawZone, PASS_Y, bankIcon } from './bank.js';

const LEVELS = {
  1: { r: 130, away: 260, time: 5 },
  2: { r: 105, away: 380, time: 4.2 },
  3: { r: 85, away: 520, time: 3.6 },
};

class BankMove {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.recv = new Receive();
    this.state = 'pass';
    this.zone = this.newZone(env.field.w / 2);
  }

  newZone(fromX) {
    const { field, stage } = this.env;
    const r = this.p.r * (1 - 0.05 * stage);
    let x, tries = 0;
    do { x = r + 40 + Math.random() * (field.w - 2 * r - 80); } while (tries++ < 30 && Math.abs(x - fromX) < this.p.away);
    return { x, y: 660 + Math.random() * 200, r };
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (this.state === 'pass') {
      if (!hit) return;
      if (hit.from.y < PASS_Y - 40) { fx.text(hit.x, 150, 'Von hinter der Linie!', '#fff', 40); return; }
      this.state = 'run';
      this.left = this.p.time / env.ramp;
      this.passAt = this.time;
      this.recv.reset();
      env.say('Lauf!');
      return;
    }
    this.left -= dt;
    if (this.recv.update(dt, ball, this.zone)) {
      const points = env.combo(15, 6, { par: 3, took: this.time - this.passAt + 1 });
      env.sound.power();
      fx.ring(this.zone.x, this.zone.y, env.palette[1], this.zone.r * 1.6);
      fx.text(this.zone.x, this.zone.y - 60, `Doppelpass! +${points}`, env.palette[1], 52);
      this.zone = this.newZone(this.zone.x);
      this.state = 'pass';
      return;
    }
    if (this.left <= 0) {
      env.miss();
      env.sound.bad();
      fx.text(this.zone.x, this.zone.y - 60, 'Zu spät', '#fff', 42);
      this.state = 'pass';
    }
  }

  draw(ctx) {
    const { env, zone: z } = this;
    const { field } = env;
    drawBoard(ctx, field, this.time);
    drawPassLine(ctx, field, this.time);
    drawZone(ctx, z, env.palette[1], this.time, this.state === 'pass' ? 'Hier annehmen' : 'Lauf!', this.state === 'pass' ? 0.75 : 1);
    if (this.state === 'run') {
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0, this.left / (this.p.time / env.ramp)) * Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.stroke();
    }
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'banddoppel',
  board: true,
  hint: 'Pass an die Bande, loslaufen und den Ball im leuchtenden Feld annehmen!',
  name: 'Doppelpass',
  duration: 60,
  scale: [1, 1.85, 4],
  medals: [[90, 400, 1000], [120, 540, 1230], [130, 740, 1850]],
  icon: bankIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.4); ctx.lineTo(-r * 0.05, -r * 0.42); ctx.lineTo(r * 0.35, r * 0.3); ctx.stroke();
    ctx.setLineDash([r * 0.06, r * 0.06]);
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.5); ctx.lineTo(r * 0.3, r * 0.5); ctx.stroke();
    ctx.setLineDash([]);
  }),
  create: (env) => new BankMove(env),
};

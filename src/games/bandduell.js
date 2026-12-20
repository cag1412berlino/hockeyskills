// Über Bande – "Banden-Pingpong" zu zweit: Das Feld ist geteilt, links spielt der eine, rechts der
// andere. Wer dran ist, passt aus seiner Hälfte an die Bande – der Ball muss in die andere Hälfte
// laufen und dort angenommen werden. Klappt das nicht, bekommt der andere den Punkt.
// Gezählt werden für das Profil die gelungenen Ballwechsel.
import { Fx } from './common.js';
import { text } from '../ui.js';
import { BankWatch, drawBoard, drawPassLine, PASS_Y, bankIcon } from './bank.js';

const TIME = { 1: 5, 2: 4.2, 3: 3.5 };

class BankDuel {
  constructor(env) {
    this.env = env;
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.turn = 0;        // 0 = links, 1 = rechts ist dran
    this.state = 'pass';
    this.score = [0, 0];
    this.rally = 0;
    this.slow = 0;
    this.prev = null;
  }

  half(x) { return x < this.env.field.w / 2 ? 0 : 1; }

  point(winner, why) {
    const { env, fx } = this;
    this.score[winner]++;
    env.miss();
    env.sound.bad();
    fx.text(env.field.w * (winner ? 0.75 : 0.25), 300, `${why} – Punkt für ${winner ? 'Rechts' : 'Links'}`, '#fff', 40);
    this.rally = 0;
    this.state = 'pass';
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    // langsam? (= angenommen)
    let v = 999;
    if (ball.visible && this.prev && dt > 0) v = Math.hypot(ball.x - this.prev.x, ball.y - this.prev.y) / dt;
    this.prev = ball.visible ? { x: ball.x, y: ball.y } : null;
    this.slow = v < 320 ? this.slow + dt : 0;
    const hit = this.watch.update(dt, ball);
    if (this.state === 'pass') {
      // Wer gerade den Ball in seiner Hälfte hat, ist dran
      if (ball.visible && ball.y > PASS_Y && this.slow > 0.3) this.turn = this.half(ball.x);
      if (!hit) return;
      if (hit.from.y < PASS_Y - 40) { fx.text(hit.x, 150, 'Von hinter der Linie!', '#fff', 40); return; }
      this.state = 'cross';
      this.left = TIME[env.level] / env.ramp;
      this.shooter = this.half(hit.from.x);
      return;
    }
    this.left -= dt;
    const other = 1 - this.shooter;
    if (ball.visible && ball.y > PASS_Y && this.half(ball.x) === other && this.slow > 0.25) {
      this.rally++;
      const points = env.combo(10, 6, { par: 3.5 });
      env.sound.pop(Math.min(5, this.rally));
      fx.text(ball.x, ball.y - 70, `Ballwechsel ${this.rally}! +${points}`, env.palette[1], 46);
      this.turn = other;
      this.state = 'pass';
      return;
    }
    if (this.left <= 0) {
      this.point(other, this.half(ball.x) === this.shooter ? 'Nicht rübergespielt' : 'Nicht angenommen');
      this.turn = this.half(ball.x);
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const [c0, c1] = env.palette;
    drawBoard(ctx, field, this.time);
    drawPassLine(ctx, field, this.time);
    // Mittellinie und aktive Hälfte
    ctx.save();
    ctx.fillStyle = this.turn ? c1 : c0;
    ctx.globalAlpha = 0.08;
    ctx.fillRect(this.turn ? field.w / 2 : 0, PASS_Y, field.w / 2, field.h - PASS_Y);
    ctx.globalAlpha = 1;
    ctx.setLineDash([10, 12]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.moveTo(field.w / 2, PASS_Y); ctx.lineTo(field.w / 2, field.h - 20); ctx.stroke();
    ctx.restore();
    text(ctx, `Links ${this.score[0]}`, field.w * 0.25, 640, 56, c0, 'center', 8, 600);
    text(ctx, `Rechts ${this.score[1]}`, field.w * 0.75, 640, 56, c1, 'center', 8, 600);
    text(ctx, this.state === 'pass' ? `${this.turn ? 'Rechts' : 'Links'} ist dran` : 'Annehmen!', field.w / 2, 410, 44, '#fff', 'center', 8, 600);
    if (this.rally > 1) text(ctx, `Ballwechsel ${this.rally}`, field.w / 2, 465, 26, 'rgba(255,255,255,0.7)', 'center', 0, 600);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandduell',
  board: true,
  hint: 'Zu zweit: abwechselnd an die Bande – der andere nimmt in seiner Hälfte an!',
  name: 'Banden-Pingpong',
  duration: 90,
  scale: [1.95, 1.85, 2.15],
  medals: [[120, 470, 1180], [110, 520, 1300], [190, 700, 1710]],
  icon: bankIcon((ctx, r) => {
    ctx.setLineDash([r * 0.06, r * 0.06]);
    ctx.beginPath(); ctx.moveTo(0, -r * 0.2); ctx.lineTo(0, r * 0.55); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.35); ctx.lineTo(0, -r * 0.42); ctx.lineTo(r * 0.4, r * 0.35); ctx.stroke();
  }),
  create: (env) => new BankDuel(env),
};

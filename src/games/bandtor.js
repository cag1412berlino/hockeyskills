// Über Bande – "Bandentor": Vor der Bande leuchtet ein Tor auf. Von hinter der Passlinie so an die
// Bande spielen, dass der Ball im Tor anschlägt. Ab "Mittel" wandert das Tor, auf "Schwer" läuft
// zusätzlich ein Torwart davor hin und her.
import { Fx } from './common.js';
import { drawSprite } from '../sprites.js';
import { text, glow, noGlow } from '../ui.js';
import { BankWatch, boardRange, drawBoard, drawPassLine, PASS_Y, bankIcon } from './bank.js';

const LEVELS = {
  1: { goal: 0.36, move: 0, keeper: false },
  2: { goal: 0.25, move: 70, keeper: false },
  3: { goal: 0.2, move: 110, keeper: true },
};

class BankGoal {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.goals = 0;
    this.place();
  }

  place() {
    const { field, stage } = this.env;
    const b = boardRange(field);
    const w = Math.max(120, b.w * this.p.goal * (1 - 0.06 * stage));
    this.goal = { x: b.x0 + w / 2 + Math.random() * Math.max(0, b.w - w), w, base: 0, phase: Math.random() * 6 };
    this.goal.base = this.goal.x;
  }

  /** Torposition jetzt (wandert ab "Mittel" hin und her, bleibt aber an der Bande). */
  now() {
    const { field } = this.env;
    const b = boardRange(field);
    const g = this.goal;
    const x = Math.max(b.x0 + g.w / 2, Math.min(b.x1 - g.w / 2, g.base + this.p.move * Math.sin(this.time * 0.9 + g.phase)));
    const kw = g.w * 0.3;
    const kx = x + (g.w / 2 - kw / 2) * Math.sin(this.time * 2.2 + g.phase);
    return { x, w: g.w, keeper: this.p.keeper ? { x: kx, w: kw } : null };
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (!hit) return;
    const g = this.now();
    const b = boardRange(env.field);
    if (hit.from.y < PASS_Y - 40) { fx.text(hit.x, 140, 'Von hinter der Linie!', '#fff', 40); return; }
    if (hit.x < b.x0 || hit.x > b.x1) { env.miss(); fx.text(hit.x, 140, 'Neben der Bande', '#fff', 40); return; }
    if (g.keeper && Math.abs(hit.x - g.keeper.x) < g.keeper.w / 2 + 10) {
      env.miss(); env.sound.bad(); fx.text(hit.x, 150, 'Gehalten!', '#fff', 50); return;
    }
    if (Math.abs(hit.x - g.x) > g.w / 2) { env.miss(); env.sound.bad(); fx.text(hit.x, 150, 'Vorbei!', '#fff', 44); return; }
    this.goals++;
    const points = env.combo(14, 6, { par: 3.2 });
    env.sound.power();
    env.shake(8);
    fx.burst(hit.x, 60, env.palette[1], 30);
    fx.text(hit.x, 160, `Tor! +${points}`, env.palette[1], 60);
    if (this.goals % 3 === 0) env.say('Klasse Tore!');
    this.place();
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const [c0, c1] = env.palette;
    drawBoard(ctx, field, this.time);
    drawPassLine(ctx, field, this.time);
    const g = this.now();
    // Tor: leuchtender Rahmen mit Netz vor der Bande
    ctx.save();
    ctx.fillStyle = c1;
    ctx.globalAlpha = 0.18;
    ctx.fillRect(g.x - g.w / 2, 0, g.w, 90);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = c1;
    ctx.lineWidth = 1.5;
    for (let x = g.x - g.w / 2; x <= g.x + g.w / 2; x += 18) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 90); ctx.stroke(); }
    for (let y = 0; y <= 90; y += 18) { ctx.beginPath(); ctx.moveTo(g.x - g.w / 2, y); ctx.lineTo(g.x + g.w / 2, y); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 7;
    glow(ctx, c1, 20);
    ctx.beginPath(); ctx.moveTo(g.x - g.w / 2, 0); ctx.lineTo(g.x - g.w / 2, 90); ctx.lineTo(g.x + g.w / 2, 90); ctx.lineTo(g.x + g.w / 2, 0); ctx.stroke();
    noGlow(ctx);
    if (g.keeper && drawSprite(ctx, 'keeper', g.keeper.x, 96, Math.max(150, g.keeper.w * 1.6))) {
      // gezeichneter Torwart
    } else if (g.keeper) {
      ctx.fillStyle = c0;
      ctx.fillRect(g.keeper.x - g.keeper.w / 2, 70, g.keeper.w, 26);
      text(ctx, 'Torwart', g.keeper.x, 120, 18, c0, 'center', 0, 600);
    }
    ctx.restore();
    text(ctx, `${this.goals}`, field.w / 2, 420, 90, 'rgba(255,255,255,0.18)', 'center', 0, 600);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandtor',
  board: true,
  hint: 'Spiel von hinter der Linie an die Bande – genau ins leuchtende Tor!',
  name: 'Bandentor',
  duration: 60,
  scale: 1.1,
  medals: [[250, 530, 760], [150, 460, 700], [30, 70, 120]],
  icon: bankIcon((ctx, r) => {
    ctx.strokeRect(-r * 0.2, -r * 0.5, r * 0.4, r * 0.25);
    ctx.beginPath(); ctx.moveTo(-r * 0.35, r * 0.45); ctx.lineTo(0, -r * 0.42); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.35, r * 0.45, r * 0.09, 0, Math.PI * 2); ctx.fill();
  }),
  create: (env) => new BankGoal(env),
};

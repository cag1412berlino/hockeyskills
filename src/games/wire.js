// Spiel "Draht" (heißer Draht): Den Ball durch einen schmalen, gewundenen Gang zum Stern führen,
// ohne die Wand zu berühren. Wer anstößt, muss zum letzten Kontrollpunkt zurück.
// Kein Tempo-Spiel: Es zählt, wie weit man sauber kommt. Mit jeder Stufe wird der Gang enger.
// Kinderfreundlich: Kurzes Streifen der Wand wird verziehen (grace), auf „Leicht“ geht es nach dem
// Anstoßen einfach weiter (nur ein kleiner Abzug), erst ab „Mittel“ zurück zum letzten Kontrollpunkt.
import { BALL_RADIUS, FIT } from '../engine.js';
import { glow, noGlow, collectible, text, tone } from '../ui.js';
import { Fx, OffTrack, pickSpan } from './common.js';
import { spline } from './line.js';

// width: Breite des Gangs, slack: wie weit der Ball über den Rand ragen darf (in Ballradien),
// grace: so lange (s) darf er an der Wand sein, bevor es zählt, reset: zurück zum Kontrollpunkt?
const LEVELS = {
  1: { width: 290, slack: 0.3, grace: 0.35, reset: false, penalty: 2, checkpoints: 4 },
  2: { width: 225, slack: 0.1, grace: 0.2, reset: true, penalty: 4, checkpoints: 3 },
  3: { width: 180, slack: -0.2, grace: 0.1, reset: true, penalty: 5, checkpoints: 3 },
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

class Wire {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.zap = 0;
    this.dir = 1;
    this.fx = new Fx();
    this.newPath(null);
  }

  /** Neuer Gang quer übers Feld; er beginnt dort, wo der letzte aufgehört hat. */
  newPath(start) {
    const { env, p } = this;
    const { field } = env;
    // Jeder Gang hat seine eigene Größe: mal ganz klein, mal halbes Feld, mal über die ganze Breite
    this.span = pickSpan(field, { margin: 130, avoid: this.span?.kind });
    const { x0, x1, y0, y1 } = this.span;
    const flip = Math.random() < 0.5 ? 0 : 1;
    const ctrl = [];
    for (let i = 0; i < 4; i++) {
      const fx = i / 3, h = y1 - y0;
      ctrl.push({
        x: this.dir > 0 ? x0 + fx * (x1 - x0) : x1 - fx * (x1 - x0),
        y: (i + flip) % 2 ? y0 + Math.random() * h * 0.25 : y0 + h * (0.7 + Math.random() * 0.3),
      });
    }
    if (start) ctrl[0] = { ...start };
    this.path = spline(ctrl, field);
    this.width = Math.max(p.width * FIT * (1 - 0.06 * env.stage), BALL_RADIUS * 3); // Ball passt immer durch
    this.guard ??= new OffTrack();
    const last = this.path.length - 1;
    const n = p.checkpoints;
    this.checkpoints = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n).map((f) => ({ at: Math.round(last * f), done: false }));
    this.outside = 0;
    this.from = 0;                       // hier geht es nach einem Fehler weiter
    this.idx = 0;
    this.running = !!start;              // beim allerersten Gang muss der Ball erst zum Start
    this.dir *= -1;
  }

  update(dt, ball) {
    const { env, path, fx } = this;
    this.time += dt;
    this.zap = Math.max(0, this.zap - dt);
    fx.update(dt);
    this.guard.update(dt, false, env, fx, ball);
    if (!ball.visible) return;

    if (!this.running) {
      if (dist(ball, path[this.from]) < 60) {
        this.running = true;
        this.idx = this.from;
        env.sound.select();
      }
      return;
    }

    // Nächstgelegene Stelle des Gangs suchen – nur in der Nähe der bisherigen Position,
    // damit man nicht in einen benachbarten Abschnitt hinüberspringen kann.
    let best = this.idx, min = Infinity;
    for (let k = Math.max(0, this.idx - 12); k < Math.min(path.length, this.idx + 16); k++) {
      const d = dist(ball, path[k]);
      if (d < min) { min = d; best = k; }
    }
    const p = this.p;
    // An der Wand? Ganz kurzes Streifen zählt noch nicht (Kinder, Kamerazittern).
    this.outside = min > this.width / 2 + BALL_RADIUS * p.slack ? this.outside + dt : 0;
    if (this.outside > p.grace && this.zap <= 0) {
      env.addScore(-p.penalty);
      env.miss();
      env.sound.bad();
      env.shake(p.reset ? 16 : 8);
      this.zap = p.reset ? 0.5 : 1;
      this.guard.hit();
      this.outside = 0;
      if (p.reset) {
        fx.text(ball.x, ball.y, `Angestoßen! -${p.penalty}`);
        this.running = false;
        return;
      }
      // Leicht: kurz rot aufleuchten, dann weiter – zurück in den Gang und weiter geht's
      fx.text(ball.x, ball.y, `Wand! -${p.penalty}`);
    }
    if (min < this.width / 2 + BALL_RADIUS) this.idx = best;

    for (const cp of this.checkpoints) {
      if (!cp.done && this.idx >= cp.at) {
        cp.done = true;
        this.from = cp.at;
        const points = env.combo(10, 12, { par: [3, 3, 2.5][env.level - 1] }); // Richtzeit je Abschnitt
        env.sound.pop(env.mult);
        fx.text(path[cp.at].x, path[cp.at].y, `+${points}`, env.palette[1]);
        fx.ring(path[cp.at].x, path[cp.at].y, env.palette[1], this.width);
      }
    }
    if (this.idx >= path.length - 3) {
      const end = path[path.length - 1];
      const points = env.combo(30, 12);
      env.sound.win();
      fx.text(end.x, end.y, `Geschafft! +${points}`, env.palette[0], 64);
      fx.burst(end.x, end.y, env.palette[0], 30);
      this.newPath(end);
    }
  }

  draw(ctx) {
    const { env, path } = this;
    const [c0, c1, c2] = env.palette;
    const last = path.length - 1;

    // Gang: erst breit in Leuchtfarbe, dann etwas schmaler dunkel darüber – übrig bleiben die Wände.
    const wall = this.zap > 0 ? this.guard.color(c0) : c0;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const q of path) ctx.lineTo(q.x, q.y);
    ctx.lineWidth = this.width + 6;
    ctx.strokeStyle = wall;
    glow(ctx, wall, 24);
    ctx.stroke();
    noGlow(ctx);
    ctx.lineWidth = this.width;
    ctx.strokeStyle = tone(c2, 9, 60);
    ctx.stroke();

    // Geschaffter Teil als feine Leuchtspur
    if (this.idx > 0) {
      ctx.beginPath();
      for (let i = 0; i <= this.idx; i++) ctx.lineTo(path[i].x, path[i].y);
      ctx.lineWidth = 3;
      ctx.strokeStyle = tone(c1, 70);
      ctx.stroke();
    }

    for (const cp of this.checkpoints) {
      const q = path[cp.at];
      ctx.beginPath();
      ctx.arc(q.x, q.y, 18, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = cp.done ? tone(c1, 70) : 'rgba(255,255,255,0.45)';
      ctx.stroke();
    }
    glow(ctx, c1, 22);
    collectible(ctx, path[last].x, path[last].y, 36 + 4 * Math.sin(this.time * 5), tone(c1, 68), this.time);
    noGlow(ctx);

    if (!this.running) {
      // Startpunkt: hier muss der Ball zuerst hin
      const s = path[this.from];
      ctx.beginPath();
      ctx.arc(s.x, s.y, 46 + 8 * Math.sin(this.time * 7), 0, Math.PI * 2);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#fff';
      glow(ctx, '#fff', 18);
      ctx.stroke();
      noGlow(ctx);
      text(ctx, 'Start', s.x, s.y - 80, 40);
    }
    this.fx.draw(ctx, env.field);
    this.guard.draw(ctx, env.field);
  }
}

export default {
  id: 'wire',
  hint: 'Führe den Ball durch den Gang, ohne die Wand zu berühren!',
  name: 'Draht',
  duration: 60,
  scale: [0.2, 0.35, 0.6],
  medals: [[140, 430, 740], [80, 500, 870], [20, 630, 1330]],
  icon(ctx, r) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = r * 0.055;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const o of [-0.1, 0.1]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, r * (0.25 + o));
      ctx.bezierCurveTo(-r * 0.2, r * (-0.55 + o), r * 0.15, r * (0.6 + o), r * 0.5, r * (-0.2 + o));
      ctx.stroke();
    }
  },
  create: (env) => new Wire(env),
};

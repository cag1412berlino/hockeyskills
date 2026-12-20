// Spiel "Fangen": Fänger jagen den Ball – je nach Stufe zwei, drei oder vier.
// Jeder Fänger jagt anders: einer direkt, einer schneidet den Weg ab, einer kommt von der Seite,
// einer ist groß und gemütlich. Fänger sind träge und können nicht eng wenden:
// Mit schnellen Richtungswechseln lässt man sie ins Leere laufen.
// Sterne bringen Punkte, die Schneeflocke friert alle Fänger kurz ein. Drei Leben.
// Die Fänger haben Launen, damit keine Sekunde wie die andere ist: Sie zittern vor Wut und stürmen dann
// los, schrumpfen (klein und flink) oder blähen sich auf (groß und träge), und wer einen Stern holt,
// lässt alle kurz erschrocken zusammenzucken.
import { BALL_RADIUS } from '../engine.js';
import { villain, tone, text } from '../ui.js';
import { Fx, randomSpot, drawCollectible, drawPickup, PICKUP_SECONDS } from './common.js';

const LEVELS = {
  1: { count: 2, speed: 95 },
  2: { count: 3, speed: 125 },
  3: { count: 4, speed: 195 },
};

// Die vier Fänger-Typen in der Reihenfolge, in der sie dazukommen.
const KINDS = [
  { name: 'direct', face: 'spike', r: 50, pace: 1 },      // läuft geradewegs auf den Ball zu
  { name: 'ahead', face: 'dart', r: 46, pace: 1.1 },      // zielt dorthin, wo der Ball gleich sein wird
  { name: 'flank', face: 'crawler', r: 46, pace: 1.05 },  // kommt von der Seite
  { name: 'heavy', face: 'brute', r: 64, pace: 0.75 },    // groß und langsam
];

class Chase {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.safe = 0;      // Sekunden Schonzeit nach dem Start und nach einem Fang
    this.frozen = 0;
    this.survive = 0;
    this.star = null;
    this.ice = null;
    this.iceIn = 10 + Math.random() * 5;
    this.fx = new Fx();
    this.chasers = KINDS.slice(0, this.p.count).map((k, i) => ({ ...k, base: k.r, x: 0, y: 0, vx: 0, vy: 0, mood: null, moodLeft: 0, nextMood: 4 + i * 2.5 + Math.random() * 3, size: 1, scare: 0 }));
    this.reset();
  }

  /** Alle Fänger zurück in die Ecken, kurze Schonzeit. */
  reset() {
    const { field } = this.env;
    const corners = [[90, 230], [field.w - 90, field.h - 90], [field.w - 90, 230], [90, field.h - 90]];
    this.chasers.forEach((c, i) => {
      [c.x, c.y] = corners[i];
      c.vx = c.vy = 0;
      c.mood = null; c.size = 1; c.r = c.base; c.scare = 0;
      c.nextMood = 3 + i * 2 + Math.random() * 3;
    });
    this.safe = 1.8;
  }

  /** Wohin der Fänger gerade will. */
  goal(c, ball) {
    const { field } = this.env;
    if (!ball.visible) return { x: field.w / 2, y: field.h / 2 + 60 };
    if (c.name === 'ahead') return { x: ball.x + ball.vx * 0.6, y: ball.y + ball.vy * 0.6 };
    if (c.name === 'flank') {
      // seitlich versetzt anlaufen; nah am Ball dann direkt zugreifen
      const d = Math.hypot(ball.x - c.x, ball.y - c.y);
      if (d < 220) return ball;
      const a = Math.atan2(ball.y - c.y, ball.x - c.x) + Math.PI / 2;
      return { x: ball.x + Math.cos(a) * 200, y: ball.y + Math.sin(a) * 200 };
    }
    return ball;
  }

  update(dt, ball) {
    const { env, p, fx } = this;
    const { field } = env;
    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);
    this.frozen = Math.max(0, this.frozen - dt);
    this.look = ball.visible ? { x: ball.x, y: ball.y } : null;
    fx.update(dt);

    if (!this.star) this.star = randomSpot(field, ball, 350);
    this.iceIn -= dt;
    if (this.iceIn <= 0 && !this.ice) {
      this.ice = { ...randomSpot(field, ball, 250), age: 0 };
      this.iceIn = 13 + Math.random() * 6;
    }
    if (this.ice && (this.ice.age += dt) > PICKUP_SECONDS) this.ice = null;

    if (this.safe <= 0 && this.frozen <= 0) {
      for (const c of this.chasers) {
        // Launen: alle paar Sekunden eine neue – zittern und losstürmen, schrumpfen oder aufblähen
        c.scare = Math.max(0, c.scare - dt);
        if (c.mood) {
          c.moodLeft -= dt;
          if (c.mood === 'shake' && c.moodLeft <= 0) { c.mood = 'dash'; c.moodLeft = 0.9; env.sound.blip?.(); }
          else if (c.moodLeft <= 0) c.mood = null;
        } else if ((c.nextMood -= dt) <= 0) {
          c.mood = ['shake', 'small', 'big'][Math.floor(Math.random() * 3)];
          c.moodLeft = c.mood === 'shake' ? 0.8 : 3.2;
          c.nextMood = (7 - env.level) + Math.random() * 4;
        }
        const want = c.mood === 'small' ? 0.6 : c.mood === 'big' ? 1.35 : 1;
        c.size += (want - c.size) * Math.min(1, 5 * dt);
        c.r = c.base * c.size;
        const g = this.goal(c, ball);
        const d = Math.hypot(g.x - c.x, g.y - c.y) || 1;
        // zitternd steht er fast still, im Sturm ist er doppelt so schnell, klein flinker, groß träger, erschrocken langsam
        const moodPace = c.mood === 'shake' ? 0.15 : c.mood === 'dash' ? 2.1 : c.mood === 'small' ? 1.3 : c.mood === 'big' ? 0.7 : 1;
        const speed = p.speed * c.pace * env.ramp * moodPace * (c.scare > 0 ? 0.35 : 1);
        // Träge Lenkung: Die Geschwindigkeit dreht sich nur allmählich zum Ziel.
        c.vx += ((g.x - c.x) / d * speed - c.vx) * Math.min(1, 2.2 * dt);
        c.vy += ((g.y - c.y) / d * speed - c.vy) * Math.min(1, 2.2 * dt);
        // Fänger halten Abstand voneinander, damit sie nicht auf einem Haufen laufen.
        for (const o of this.chasers) {
          if (o === c) continue;
          const dd = Math.hypot(c.x - o.x, c.y - o.y) || 1;
          const min = c.r + o.r + 30;
          if (dd < min) { c.vx += ((c.x - o.x) / dd) * (min - dd) * 4 * dt * 10; c.vy += ((c.y - o.y) / dd) * (min - dd) * 4 * dt * 10; }
        }
        c.x = Math.min(field.w - c.r, Math.max(c.r, c.x + c.vx * dt));
        c.y = Math.min(field.h - c.r, Math.max(c.r + 140, c.y + c.vy * dt));
      }
    }
    if (!ball.visible) return;

    // Jede Sekunde in Freiheit zählt.
    this.survive += dt;
    if (this.survive >= 1) { this.survive -= 1; env.addScore(2); }

    if (Math.hypot(this.star.x - ball.x, this.star.y - ball.y) < 48 + BALL_RADIUS) {
      const points = env.combo(10, 4, { par: 3 }); // schneller zum Stern = mehr
      env.sound.pop(env.mult);
      fx.text(this.star.x, this.star.y, `+${points}`, env.palette[1], 50 + env.mult * 8);
      fx.burst(this.star.x, this.star.y, env.palette[1], 16);
      // die Fänger zucken erschrocken zusammen und werden kurz langsamer
      for (const c of this.chasers) c.scare = 0.7;
      this.star = randomSpot(field, ball, 350);
    }
    if (this.ice && Math.hypot(this.ice.x - ball.x, this.ice.y - ball.y) < 46 + BALL_RADIUS) {
      env.sound.power();
      this.frozen = 3;
      fx.text(this.ice.x, this.ice.y, 'Eingefroren!', env.palette[2]);
      fx.ring(this.ice.x, this.ice.y, '#fff', 220);
      this.ice = null;
    }

    if (this.safe <= 0 && this.frozen <= 0) {
      for (const c of this.chasers) {
        if (Math.hypot(c.x - ball.x, c.y - ball.y) < c.r * 0.75 + BALL_RADIUS) {
          env.sound.bad();
          env.miss();
          env.shake(26);
          fx.flash(0.45);
          fx.text(ball.x, ball.y, 'Gefangen!');
          env.loseLife();
          this.reset();
          break;
        }
      }
    }
  }

  draw(ctx) {
    const { env } = this;
    const [, c1, c2] = env.palette;
    if (this.star) drawCollectible(ctx, this.star, c1, this.time);
    if (this.ice) drawPickup(ctx, this.ice, 'ice', c2, this.time);
    for (const c of this.chasers) {
      // In der Schonzeit blinken die Fänger, eingefroren sind sie blass und stehen still.
      ctx.globalAlpha = this.safe > 0 ? 0.35 + 0.3 * Math.sin(this.time * 12) : this.frozen > 0 ? 0.45 : 1;
      // Zittern vor dem Sturm und beim Erschrecken; im Sturm zieht er eine Spur hinter sich her
      const still = this.frozen > 0 || this.safe > 0;
      const jit = still ? 0 : c.mood === 'shake' ? 7 : c.scare > 0 ? 4 : 0;
      const jx = jit ? (Math.random() - 0.5) * 2 * jit : 0, jy = jit ? (Math.random() - 0.5) * 2 * jit : 0;
      const squash = c.scare > 0 && !still ? 1 - 0.25 * (c.scare / 0.7) : 1;
      if (c.mood === 'dash' && !still) {
        const v = Math.hypot(c.vx, c.vy) || 1;
        for (let k = 1; k <= 3; k++) {
          ctx.globalAlpha = 0.28 - k * 0.07;
          villain(ctx, c.face, c.x - (c.vx / v) * k * 34, c.y - (c.vy / v) * k * 34, c.r * (1 - k * 0.08), this.time * c.pace, this.look, Math.atan2(c.vy, c.vx));
        }
        ctx.globalAlpha = 1;
      }
      villain(ctx, c.face, c.x + jx, c.y + jy, c.r * squash, this.frozen > 0 ? 0 : this.time * c.pace * (c.mood === 'dash' ? 2 : 1), this.look, Math.atan2(c.vy, c.vx));
      if (c.mood === 'shake' && !still) text(ctx, '!', c.x, c.y - c.r - 26, 54, '#fff', 'center', 0, 600);
      if (this.frozen > 0) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r + 10, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = tone(c2, 75);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (this.safe > 0 && this.time > 2) text(ctx, 'Weiter!', env.field.w / 2, 420, 70);
    this.fx.draw(ctx, env.field);
  }
}

export default {
  id: 'chase',
  hint: 'Lass dich nicht fangen!',
  name: 'Fangen',
  duration: 60,
  lives: 3,
  scale: [0.35, 0.5, 0.5],
  medals: [[110, 430, 960], [150, 550, 1300], [160, 620, 1400]],
  icon(ctx, r) {
    // Ball vorneweg, zwei Fänger hinterher
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(r * 0.38, -r * 0.22, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = r * 0.05;
    ctx.lineJoin = 'round';
    for (const [x, y, s] of [[-0.3, 0.2, 0.26], [0.02, -0.02, 0.2]]) {
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const rr = r * s * (i % 2 ? 0.62 : 1);
        ctx.lineTo(r * x + Math.cos(a) * rr, r * y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.stroke();
    }
  },
  create: (env) => new Chase(env),
};

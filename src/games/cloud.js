// Spiel "Wolke": Ein Ziel treffen – aber dazwischen wabert eine Gewitterwolke.
// Die Wolke ist groß, zieht ständig umher, verändert ihre Form und wird kräftig größer und kleiner.
// Der Ball muss außen herum. Auf "Mittel" pendelt sie zusätzlich, auf "Schwer" stellt sie sich in den Weg. In späten Stufen
// wandert das Ziel und eine zweite kleine Wolke kreist um die große.
import { BALL_RADIUS, SIZE } from '../engine.js';
import { glow, noGlow, creature, eyes } from '../ui.js';
import { Fx, StopZones } from './common.js';
import { drawSprite } from '../sprites.js';

// r: Grundgröße der Wolke, wander: wie weit sie ständig umherzieht, sway: Pendeln quer zum Weg,
// chase: wie schnell sie sich in den Weg schiebt (Feld-Einheiten pro Sekunde)
const LEVELS = {
  1: { r: 200, target: 95, wander: 170, sway: 0, chase: 0, stop: 380 },
  2: { r: 200, target: 78, wander: 200, sway: 240, chase: 0, stop: 300 },
  3: { r: 210, target: 52, wander: 150, sway: 0, chase: 340, stop: 200 },
};

/** Eine Wolke als weiche, sich verformende Blase. */
class Blob {
  constructor(r) {
    this.base = r;
    this.x = 0;
    this.y = 0;
    this.seed = Math.random() * 100;
    this.breathe = 0.35; // wie stark sie größer und kleiner wird
    this.angry = 0;
  }

  /** Abstand des Randes von der Mitte in Richtung a zum Zeitpunkt t. */
  radius(a, t) {
    const s = this.seed;
    // atmet kräftig: schnell größer und kleiner, dazu wabert der Rand
    const size = 1 + this.breathe * Math.sin(t * 1.9 + s);
    const wobble = 0.18 * Math.sin(3 * a + t * 2.6 + s) + 0.12 * Math.sin(5 * a - t * 3.1 + s * 2) + 0.08 * Math.sin(2 * a + t * 1.6);
    return this.base * size * (1 + wobble);
  }

  touches(ball, t) {
    const a = Math.atan2(ball.y - this.y, ball.x - this.x);
    // etwas kleiner als die gezeichnete Wolke: knapp vorbei zählt noch als vorbei
    return Math.hypot(ball.x - this.x, ball.y - this.y) < this.radius(a, t) * 0.75 + BALL_RADIUS * 0.3;
  }

  draw(ctx, t, look) {
    const { x, y } = this;
    // gezeichnete Gewitterwolke, atmet leicht mit
    if (drawSprite(ctx, 'cloud', x, y, this.radius(0, t) * 3.8)) return;
    const n = 56;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius(a, t);
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(x, y - this.base * 0.3, this.base * 0.1, x, y, this.base * 1.4);
    g.addColorStop(0, this.angry > 0 ? '#f4f4ff' : '#8f8fa8');
    g.addColorStop(1, this.angry > 0 ? '#9a9ab8' : '#2c2c40');
    ctx.fillStyle = g;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff';
    glow(ctx, '#fff', this.angry > 0 ? 44 : 20);
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    // Gelegentliches Wetterleuchten im Inneren
    if (Math.sin(t * 2.3 + this.seed) > 0.86) {
      ctx.beginPath();
      let bx = x - this.base * 0.1, by = y + this.base * 0.2;
      ctx.moveTo(bx, by);
      for (let i = 0; i < 4; i++) {
        bx += (i % 2 ? -1 : 1) * this.base * 0.22;
        by += this.base * 0.16;
        ctx.lineTo(bx, by);
      }
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    }
    eyes(ctx, x, y - this.base * 0.1, this.base * 0.75, look?.x ?? x, look?.y ?? y + 1, true);
  }
}

class Cloud {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.hurt = 0;
    this.roundTime = 0;
    this.target = null;
    this.R = this.p.r * SIZE; // Wolke, passend zur Feldgröße
    this.cloud = new Blob(this.R);
    this.mini = new Blob(this.R * 0.45);
    this.fx = new Fx();
    this.stops = new StopZones(this.p.stop);
  }

  /** Neues Ziel weit weg vom Ball, die Wolke genau dazwischen. */
  newRound(ball) {
    const { field, palette } = this.env;
    const from = ball.visible ? ball : { x: field.w / 2, y: field.h / 2 };
    const r = this.p.target * SIZE * (1 - 0.06 * this.env.stage);
    // Von mehreren zufälligen Stellen die nehmen, die am weitesten vom Ball entfernt ist.
    let t = null, far = -1;
    for (let tries = 0; tries < 8; tries++) {
      const c = { x: r + 40 + Math.random() * (field.w - 2 * r - 80), y: r + 190 + Math.random() * (field.h - 2 * r - 230), r };
      const d = Math.hypot(c.x - from.x, c.y - from.y);
      if (d > far) { far = d; t = c; }
    }
    t.color = palette[Math.floor(Math.random() * palette.length)];
    const a = Math.random() * Math.PI * 2;
    t.vx = Math.cos(a) * 45;
    t.vy = Math.sin(a) * 45;
    this.target = t;
    const len = Math.hypot(t.x - from.x, t.y - from.y) || 1;
    const c = this.cloud;
    c.bx = c.x = (from.x + t.x) / 2;                // Grundposition
    c.by = c.y = (from.y + t.y) / 2;
    c.nx = -(t.y - from.y) / len;                   // quer zum direkten Weg
    c.ny = (t.x - from.x) / len;
    this.roundTime = 0;
  }

  update(dt, ball) {
    const { env, p, fx, cloud: c, mini } = this;
    const { field } = env;
    this.time += dt;
    this.roundTime += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    this.look = ball.visible ? { x: ball.x, y: ball.y } : null;
    c.angry = mini.angry = this.hurt > 0.8 ? 1 : 0;
    c.breathe = Math.min(0.5, 0.3 + 0.06 * env.stage); // atmet mit jeder Stufe stärker
    fx.update(dt);

    if (this.stops.update(dt, ball).length) {
      env.addScore(-5);
      env.miss();
      env.sound.bad();
      fx.text(ball.x, ball.y, 'Zu weit! -5');
    }

    if (!this.target) this.newRound(ball);
    const t = this.target;

    // Ab Stufe 1 wandert das Ziel langsam.
    if (env.stage >= 1) {
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      if (t.x < t.r + 30 || t.x > field.w - t.r - 30) t.vx *= -1;
      if (t.y < t.r + 180 || t.y > field.h - t.r - 30) t.vy *= -1;
    }

    // Die Wolke zieht ständig umher (auf jeder Stufe) und pendelt quer zum Weg.
    const tt = this.time * env.ramp;
    const s = p.sway ? Math.sin(tt * 2.4) * p.sway : 0;
    const wx = (Math.sin(tt * 1.7 + c.seed) + 0.5 * Math.sin(tt * 3.1 + 2)) * p.wander;
    const wy = (Math.cos(tt * 1.3 + c.seed) + 0.5 * Math.sin(tt * 2.7 + 1)) * p.wander * 0.7;
    if (!p.chase) {
      c.x = c.bx + c.nx * s + wx;
      c.y = c.by + c.ny * s + wy;
    }
    if (p.chase && ball.visible) {
      // Die Wolke schiebt sich immer wieder zwischen Ball und Ziel.
      const gx = ball.x + (t.x - ball.x) * 0.55 + wx * 0.6, gy = ball.y + (t.y - ball.y) * 0.55 + wy * 0.6;
      const d = Math.hypot(gx - c.x, gy - c.y);
      const step = Math.min(d, p.chase * env.ramp * dt);
      if (d > 1) { c.x += ((gx - c.x) / d) * step; c.y += ((gy - c.y) / d) * step; }
    }
    // Die Wolke darf das Ziel nie ganz verdecken.
    const dc = Math.hypot(c.x - t.x, c.y - t.y);
    const min = this.R * (1 + c.breathe) * 1.05 + t.r + 30;
    if (dc < min && dc > 0) { c.x = t.x + ((c.x - t.x) / dc) * min; c.y = t.y + ((c.y - t.y) / dc) * min; }

    this.hasMini = env.stage >= 2;
    // Wolke im Feld halten
    c.x = Math.max(this.R * 0.5, Math.min(field.w - this.R * 0.5, c.x));
    c.y = Math.max(this.R * 0.5, Math.min(field.h - this.R * 0.5, c.y));

    // Ab Stufe 2 kreist eine kleine Wolke um die große.
    mini.breathe = c.breathe;
    mini.x = c.x + Math.cos(this.time * 2) * this.R * 2.1;
    mini.y = c.y + Math.sin(this.time * 2) * this.R * 2.1;

    if (!ball.visible) return;

    if (this.hurt <= 0 && (c.touches(ball, this.time) || (this.hasMini && mini.touches(ball, this.time)))) {
      env.addScore(-10);
      env.miss();
      env.sound.bad();
      env.shake(18);
      this.hurt = 1.2;
      fx.flash(0.4);
      fx.text(ball.x, ball.y, '-10');
    }

    if (Math.hypot(ball.x - t.x, ball.y - t.y) < t.r + BALL_RADIUS) {
      // schnell = mehr Punkte
      const points = env.combo(15, 4, { par: 3, took: this.roundTime });
      env.sound.pop(env.mult);
      fx.text(t.x, t.y, `+${points}`, t.color, 50 + env.mult * 8);
      fx.burst(t.x, t.y, t.color);
      fx.ring(t.x, t.y, t.color, t.r * 1.8);
      this.stops.add(t.x, t.y, t.color);
      this.newRound(ball);
    }
  }

  draw(ctx) {
    const { target: t } = this;
    this.stops.draw(ctx);
    if (t) {
      const k = Math.min(1, this.roundTime / 0.3);
      creature(ctx, t.x, t.y, t.r * k * (1.25 - 0.25 * k), t.color, this.look, this.time);
      this.cloud.draw(ctx, this.time, this.look);
      if (this.hasMini) this.mini.draw(ctx, this.time, this.look);
    }
    this.fx.draw(ctx, this.env.field);
  }
}

export default {
  id: 'cloud',
  hint: 'Triff die Kugel, aber weiche der Wolke aus!',
  name: 'Wolke',
  duration: 60,
  scale: [0.95, 1.1, 2.2],
  medals: [[50, 460, 1150], [90, 600, 1450], [70, 800, 2000]],
  icon(ctx, r) {
    const s = r * 0.56;
    ctx.beginPath();
    for (const [px, py, pr] of [[-0.55, 0.15, 0.5], [0, -0.25, 0.62], [0.55, 0.1, 0.52], [-0.1, 0.3, 0.55], [0.3, 0.32, 0.45]]) {
      ctx.moveTo((px + pr) * s, py * s);
      ctx.arc(px * s, py * s, pr * s, 0, Math.PI * 2);
    }
    // weiße Wolke (wie alle Symbole weiß auf dem farbigen Knopf)
    ctx.fillStyle = '#fff';
    ctx.fill();
  },
  create: (env) => new Cloud(env),
};

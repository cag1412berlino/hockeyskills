// Spiel "Tippen": Den Ball so oft wie möglich über die Linie und zurück ziehen –
// schnelle Berührungen wie beim Vorhand-Rückhand-Wechsel.
// Gezählt wird erst, wenn der Ball auf der anderen Seite die gestrichelte Marke erreicht.
// "Leicht": ruhige Linie, kurze Wege. Ab "Mittel" liegen die Marken weiter auseinander (längere
// Zieher), die Linie wandert ständig und schwenkt, und es gibt Überraschungen: Drehung, Sprung,
// Goldlinie (doppelte Punkte). Auf "Schwer" atmet zusätzlich der Abstand der Marken.
// Auf jeder Stufe kommt immer wieder die Phase "Breit ziehen!": Die Marken rücken weit auseinander
// (gut ein halber Meter von Marke zu Marke) – große Vorhand-Rückhand-Züge, dafür doppelte Punkte.
import { glow, noGlow, text, tone } from '../ui.js';
import { cm } from '../engine.js';
import { Fx } from './common.js';
import { gold } from './spectacle.js';

const LEVELS = {
  //   Abstand der Marke von der Linie, "schnell" heißt unter so vielen Sekunden,
  //   wie weit die Linie wandert (x, y), wie stark sie schwenkt (Bogenmaß), Überraschung alle n Wechsel
  1: { gap: 70, fast: 1.1, drift: [0, 0], sway: 0, every: 0 },
  2: { gap: 100, fast: 1.0, drift: [170, 70], sway: 0.4, every: 9 },
  3: { gap: 135, fast: 0.9, drift: [270, 100], sway: 0.7, every: 7 },
};
const REACH = 460;      // so weit von der Linienmitte zählt ein Wechsel noch
const MOVE_EVERY = 12;  // nach so vielen Wechseln zieht die Linie um (Leicht)
const WIDE_EVERY = 14;  // nach so vielen Wechseln beginnt eine breite Phase
const WIDE_TAPS = 8;    // so viele breite Züge dauert sie
const WIDE_GAP = 1.6;   // so viel weiter liegen die Marken dann auseinander
// Echte Wege: Von Marke zu Marke sind es mindestens 50 cm, in der breiten Phase mindestens 80 cm –
// umgerechnet aus der eingestellten Feldhöhe. So wird es ein richtiger Vorhand-Rückhand-Zug.
const MIN_PULL_CM = 50, WIDE_PULL_CM = 80;
const SURPRISES = [
  { id: 'turn', name: 'Drehung!' },
  { id: 'jump', name: 'Sprung!' },
  { id: 'gold', name: 'Goldlinie – doppelte Punkte!' },
];

class Taps {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.since = 0;
    this.count = 0;
    this.side = 0;     // auf welcher Seite der Ball zuletzt die Marke erreicht hat
    this.fx = new Fx();
    this.goldLeft = 0; // Sekunden Goldlinie
    this.wideLeft = 0; // breite Züge, die noch ausstehen
    this.wide = 0;     // 0..1: wie weit die Marken gerade auseinandergefahren sind
    this.sign = null;
    this.last = null;
    // Mitte und Richtung der Linie, jeweils aktuell und Ziel (für weiches Umziehen)
    this.c = { x: env.field.w / 2, y: 570, a: Math.PI / 2 };
    this.goal = { ...this.c };
    this.now = { ...this.c, gap: this.p.gap };
  }

  relocate() {
    const { field, stage } = this.env;
    this.goal = {
      x: 340 + Math.random() * (field.w - 680),
      y: 430 + Math.random() * (field.h - 720),
      a: stage >= 2 || this.env.level >= 2 ? Math.PI / 2 + (Math.floor(Math.random() * 4) * Math.PI) / 4 : Math.PI / 2,
    };
    this.side = 0;
  }

  /** Überraschung ab "Mittel": jedes Mal eine andere als zuletzt. */
  surprise() {
    const { env, fx } = this;
    const s = SURPRISES.filter((x) => x !== this.last)[Math.floor(Math.random() * (SURPRISES.length - 1))];
    this.last = s;
    this.sign = { str: s.name, age: 0 };
    env.say(s.name.replace(/ –.*|!/g, ''));
    if (s.id === 'turn') { this.goal.a += Math.PI / 2; this.side = 0; }
    else if (s.id === 'jump') this.relocate();
    else { this.goldLeft = 6; env.sound.power(); fx.burst(this.now.x, this.now.y, gold(62), 30); }
  }

  update(dt, ball) {
    const { env, p, fx, c, goal } = this;
    this.time += dt;
    this.since += dt;
    this.goldLeft = Math.max(0, this.goldLeft - dt);
    if (this.sign && (this.sign.age += dt) > 1.8) this.sign = null;
    fx.update(dt);
    const k = Math.min(1, 4 * dt);
    c.x += (goal.x - c.x) * k;
    c.y += (goal.y - c.y) * k;
    c.a += (goal.a - c.a) * k;
    // Ab "Mittel" wandert und schwenkt die Linie ständig, auf "Schwer" atmet auch der Abstand der Marken
    const t = this.time, { field } = env;
    const now = this.now;
    now.x = Math.max(300, Math.min(field.w - 300, c.x + p.drift[0] * Math.sin(t * 0.45)));
    now.y = Math.max(400, Math.min(field.h - 330, c.y + p.drift[1] * Math.sin(t * 0.7 + 1)));
    now.a = c.a + p.sway * Math.sin(t * 0.6);
    this.wide += ((this.wideLeft > 0 ? 1 : 0) - this.wide) * Math.min(1, 5 * dt);
    const base = Math.max(p.gap, cm(MIN_PULL_CM / 2)) + (env.level >= 3 ? 25 * Math.sin(t * 0.9) : 0);
    const wideGap = Math.max(base * WIDE_GAP, cm(WIDE_PULL_CM / 2));
    // nie weiter, als das Feld hergibt
    now.gap = Math.min(base + (wideGap - base) * this.wide, field.h * 0.3);
    if (!ball.visible) return;
    if (Math.hypot(ball.x - now.x, ball.y - now.y) > REACH) { this.side = 0; return; }

    // Abstand des Balls von der Linie, mit Vorzeichen für die Seite
    const s = (ball.x - now.x) * -Math.sin(now.a) + (ball.y - now.y) * Math.cos(now.a);
    const side = s > now.gap ? 1 : s < -now.gap ? -1 : 0;
    if (!side || side === this.side) return;
    if (this.side) {
      this.count++;
      // Breite Züge dauern länger: mehr Zeit für „schnell“ und doppelte Punkte
      const wide = this.wideLeft > 0;
      const fast = p.fast * (wide ? 1.9 : 1);
      const base = (this.since <= fast ? 3 : this.since <= fast * 1.8 ? 2 : 1) * (wide ? 2 : 1);
      const points = env.combo(base * (this.goldLeft > 0 ? 2 : 1), fast * 3.5);
      env.sound.pop(Math.min(5, env.mult + 1));
      fx.text(ball.x, ball.y, `+${points}`, this.goldLeft > 0 ? gold(65) : env.palette[1], 40);
      this.since = 0;
      if (wide && --this.wideLeft === 0) { this.sign = { str: 'Wieder eng!', age: 0 }; env.say('Wieder eng'); }
      else if (!wide && this.count % WIDE_EVERY === 0) {
        this.wideLeft = WIDE_TAPS;
        this.sign = { str: 'Breit ziehen – doppelte Punkte!', age: 0 };
        env.say('Breit ziehen');
        env.sound.power();
        fx.burst(now.x, now.y, env.palette[1], 30);
      } else if (p.every && this.count % p.every === 0) this.surprise();
      else if (!p.every && env.stage >= 1 && this.count % MOVE_EVERY === 0) this.relocate();
    }
    this.side = side;
  }

  draw(ctx) {
    const { env, now } = this;
    const [c0, c1] = env.palette;
    const golden = this.goldLeft > 0;
    const line = golden ? gold(60) : c0;
    ctx.save();
    ctx.translate(now.x, now.y);
    ctx.rotate(now.a);
    // Marken links und rechts der Linie
    // die beiden Marken: kräftige weiße Linien, in der breiten Phase noch dicker
    ctx.lineCap = 'round';
    ctx.lineWidth = 6 + 6 * this.wide;
    ctx.strokeStyle = golden ? gold(70) : '#ffffff';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-250, s * now.gap);
      ctx.lineTo(250, s * now.gap);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-280, 0);
    ctx.lineTo(280, 0);
    ctx.lineWidth = golden ? 14 : 10;
    ctx.lineCap = 'round';
    ctx.strokeStyle = line;
    glow(ctx, line, golden ? 40 : 26);
    ctx.stroke();
    noGlow(ctx);
    ctx.restore();
    const ty = now.y - 330 < 200 ? now.y + 340 : now.y - 330;
    text(ctx, this.count, now.x, ty, 110, golden ? gold(70) : tone(c1, 75), 'center', 12);
    if (golden) text(ctx, `x2 · ${Math.ceil(this.goldLeft)}`, now.x, ty + 70, 30, gold(70), 'center', 8, 600);
    if (this.sign) {
      const a = this.sign.age, k = a < 0.25 ? a / 0.25 : a > 1.4 ? (1.8 - a) / 0.4 : 1;
      ctx.globalAlpha = Math.max(0, k);
      text(ctx, this.sign.str, env.field.w / 2, 200, 46, '#fff', 'center', 12, 600);
      ctx.globalAlpha = 1;
    }
    this.fx.draw(ctx, env.field);
  }
}

export default {
  id: 'taps',
  hint: 'Zieh den Ball so oft du kannst über die Linie – bei „Breit ziehen“ ganz weit!',
  name: 'Tippen',
  kpi: 'Wechsel',
  kpiGoal: [30, 40, 50],
  duration: 60,
  scale: [0.35, 0.35, 0.55],
  medals: [[160, 450, 750], [150, 510, 930], [150, 650, 1330]],
  icon(ctx, r) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = r * 0.055;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 0.5);
    ctx.moveTo(-r * 0.4, -r * 0.2); ctx.lineTo(r * 0.4, -r * 0.2);
    ctx.moveTo(r * 0.28, -r * 0.3); ctx.lineTo(r * 0.4, -r * 0.2); ctx.lineTo(r * 0.28, -r * 0.1);
    ctx.moveTo(r * 0.4, r * 0.2); ctx.lineTo(-r * 0.4, r * 0.2);
    ctx.moveTo(-r * 0.28, r * 0.1); ctx.lineTo(-r * 0.4, r * 0.2); ctx.lineTo(-r * 0.28, r * 0.3);
    ctx.stroke();
  },
  create: (env) => new Taps(env),
};

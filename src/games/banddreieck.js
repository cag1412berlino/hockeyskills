// Über Bande – "Bande-Dreieck": Mit der Rückhand an die Bande, den Ball auf der Vorhandseite annehmen
// und dann mit einem großen Vorhand-Zieher hinter der Passlinie zurück auf die Rückhandseite ziehen –
// ein Dreieck: Bande, Annahme, Zieher. Nach zwei Dreiecken geht es andersherum (Vorhand an die Bande,
// Rückhand annehmen, Rückhand-Zieher). Beim Zieher muss der Ball hinter der Linie bleiben.
// Auf höheren Stufen liegen die Felder weiter auseinander (größerer Zieher) und die Zeit wird knapper.
import { Fx } from './common.js';
import { BankWatch, Receive, boardRange, drawBoard, drawPassLine, drawZone, PASS_Y, bankIcon } from './bank.js';

const LEVELS = {
  1: { r: 120, spread: [220, 300], time: 5, pull: 4.5 },
  2: { r: 100, spread: [280, 400], time: 4.2, pull: 3.8 },
  3: { r: 85, spread: [340, 520], time: 3.6, pull: 3.2 },
};
const NAME = { back: 'Rückhand', fore: 'Vorhand' };
const other = (side) => (side === 'back' ? 'fore' : 'back');

class BankTriangle {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.recv = new Receive();
    this.side = 'back';   // von welcher Seite gerade an die Bande gespielt wird
    this.state = 'pass';  // pass → receive → pull → pass …
    this.triangles = 0;
    this.layout();
  }

  /** Lage der beiden Felder hinter der Passlinie: Rückhand links, Vorhand rechts (Linkshänder gespiegelt). */
  layout() {
    const { field, lefty, stage } = this.env;
    const b = boardRange(field);
    const hand = lefty ? -1 : 1;
    const cx = (b.x0 + b.x1) / 2 + (Math.random() - 0.5) * Math.min(160, b.w * 0.15);
    const half = this.p.spread[0] + Math.random() * (this.p.spread[1] - this.p.spread[0]);
    const r = this.p.r * (1 - 0.05 * stage);
    const clampX = (x) => Math.max(r + 30, Math.min(field.w - r - 30, x));
    const y = () => Math.min(field.h - r - 30, PASS_Y + r + 70 + Math.random() * 140);
    this.pads = {
      back: { x: clampX(cx - hand * half), y: y(), r },
      fore: { x: clampX(cx + hand * half), y: y(), r },
    };
  }

  get from() { return this.pads[this.side]; }
  get to() { return this.pads[other(this.side)]; }
  /** Der Zieher läuft von der Annahmeseite zurück: nach Rückhand-Pass ein Vorhand-Zieher und umgekehrt. */
  get pullName() { return `${NAME[other(this.side)]}-Zieher`; }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (this.state === 'pass') {
      if (!hit) return;
      const f = this.from;
      // großzügig: Die Kamera sieht den Pass erst, wenn der Ball schon unterwegs ist
      if (Math.hypot(hit.from.x - f.x, hit.from.y - f.y) > f.r * 1.7 + 160) {
        fx.text(hit.x, 160, `Aus dem ${NAME[this.side]}-Feld passen!`, '#fff', 38);
        return;
      }
      this.state = 'receive';
      this.left = this.p.time / env.ramp;
      this.passAt = this.time;
      this.recv.reset();
      env.sound.blip();
      return;
    }
    this.left -= dt;
    if (this.state === 'receive') {
      if (this.recv.update(dt, ball, this.to)) {
        const points = env.combo(5, 6, { par: 3, took: this.time - this.passAt + 1 });
        env.sound.pop(env.mult);
        fx.ring(this.to.x, this.to.y, env.palette[1], this.to.r * 1.5);
        fx.text(this.to.x, this.to.y - 60, `Angenommen! +${points} – jetzt ${this.pullName}!`, env.palette[1], 40);
        this.state = 'pull';
        this.left = this.p.pull / env.ramp;
        this.pullAt = this.time;
        this.crossed = false;
        return;
      }
      if (this.left <= 0) this.fail(this.to, 'Nicht angenommen');
      return;
    }
    // Zieher: zurück ins Startfeld, ohne über die Linie zu kommen
    if (ball.visible && ball.y < PASS_Y - 30 && !this.crossed) {
      this.crossed = true;
      fx.text(ball.x, PASS_Y - 70, 'Hinter der Linie bleiben!', '#fff', 40);
      env.sound.bad();
    }
    const f = this.from;
    if (ball.visible && Math.hypot(ball.x - f.x, ball.y - f.y) < f.r) {
      if (this.crossed) {
        env.miss();
        fx.text(f.x, f.y - 60, 'Zieher über der Linie – nochmal!', '#fff', 38);
      } else {
        const points = env.combo(5, 6, { par: 2.2, took: this.time - this.pullAt + 1 });
        this.triangles++;
        env.sound.pop(env.mult + 1);
        fx.ring(f.x, f.y, env.palette[0], f.r * 1.8);
        fx.text(f.x, f.y - 60, `${this.pullName}! Dreieck +${points}`, env.palette[0], 44);
      }
      this.next();
      return;
    }
    if (this.left <= 0) this.fail(f, 'Zieher zu langsam');
  }

  fail(zone, msg) {
    const { env, fx } = this;
    env.miss();
    env.sound.bad();
    fx.text(zone.x, zone.y - 60, msg, '#fff', 40);
    this.state = 'pass';
  }

  /** Nächstes Dreieck; nach jedem zweiten geht es andersherum. */
  next() {
    this.state = 'pass';
    const keep = { ...this.from }; // hier liegt der Ball – hier geht es weiter
    if (this.triangles > 0 && this.triangles % 2 === 0) {
      this.side = other(this.side);
      this.fx.text(this.env.field.w / 2, 300, `Andersrum: ${NAME[this.side]} an die Bande!`, '#fff', 50);
    }
    this.layout();
    this.pads[this.side] = keep;
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const [c0, c1] = env.palette;
    const T = this.time;
    drawBoard(ctx, field, T);
    drawPassLine(ctx, field, T, 'Zieher hinter der Linie');
    const f = this.from, t = this.to;
    // das Dreieck: Pass zur Bande, Abprall zur Annahme, Zieher zurück
    const hx = (f.x + t.x) / 2;
    const seg = (a, b, on) => {
      ctx.save();
      ctx.setLineDash([6, 18]);
      ctx.lineDashOffset = on ? -T * 40 : 0;
      ctx.lineWidth = on ? 6 : 3;
      ctx.strokeStyle = on ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
    };
    seg(f, { x: hx, y: 30 }, this.state === 'pass');
    seg({ x: hx, y: 30 }, t, this.state === 'receive');
    seg(t, f, this.state === 'pull');
    // Pfeilspitze am Zieher
    if (this.state === 'pull') {
      const a = Math.atan2(f.y - t.y, f.x - t.x), d = f.r + 16;
      const px = f.x - Math.cos(a) * d, py = f.y - Math.sin(a) * d;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.cos(a - 0.5) * 34, py - Math.sin(a - 0.5) * 34);
      ctx.lineTo(px - Math.cos(a + 0.5) * 34, py - Math.sin(a + 0.5) * 34);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    const startLabel = this.state === 'pass' ? `${NAME[this.side]}: an die Bande` : this.state === 'pull' ? `${this.pullName}: hierher` : NAME[this.side];
    drawZone(ctx, f, c0, T, startLabel, this.state === 'receive' ? 0.5 : 1);
    drawZone(ctx, t, c1, T, this.state === 'receive' ? `${NAME[other(this.side)]}: annehmen` : NAME[other(this.side)], this.state === 'receive' ? 1 : 0.6);
    // Zeit für Annahme oder Zieher
    if (this.state !== 'pass') {
      const z = this.state === 'receive' ? t : f, full = (this.state === 'receive' ? this.p.time : this.p.pull) / env.ramp;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0, this.left / full) * Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.stroke();
    }
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'banddreieck',
  board: true,
  hint: 'Rückhand an die Bande, Vorhand annehmen, großer Vorhand-Zieher zurück – dann andersherum!',
  name: 'Bande-Dreieck',
  duration: 60,
  scale: [2, 3.65, 4],
  medals: [[160, 460, 1150], [100, 490, 1220], [30, 280, 700]],
  icon: bankIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(-r * 0.42, r * 0.38); ctx.lineTo(0, -r * 0.42); ctx.lineTo(r * 0.42, r * 0.38); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.42, r * 0.38, r * 0.12, 0, Math.PI * 2); ctx.fill();
  }),
  create: (env) => new BankTriangle(env),
};

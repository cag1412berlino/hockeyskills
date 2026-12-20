// Über Bande – "Rückhand – Vorhand": Aus dem Feld auf der Rückhandseite an die Bande passen und den
// zurückkommenden Ball im Feld auf der Vorhandseite annehmen – dann andersherum. Die Felder
// wechseln ständig ihre Lage, auf höheren Stufen werden sie kleiner und liegen weiter auseinander.
import { Fx } from './common.js';
import { BankWatch, Receive, boardRange, drawBoard, drawZone, bankIcon } from './bank.js';

const LEVELS = {
  1: { r: 120, spread: [200, 300], time: 5 },
  2: { r: 95, spread: [260, 400], time: 4.2 },
  3: { r: 78, spread: [320, 520], time: 3.5 },
};

class BankBF {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.recv = new Receive();
    this.side = 'back';   // wo gerade gepasst wird
    this.state = 'start'; // start: Ball ins Startfeld und passen · receive: im anderen Feld annehmen
    this.layout();
  }

  /** Lage der beiden Felder: Rückhand links, Vorhand rechts (Linkshänder gespiegelt). */
  layout() {
    const { field, lefty } = this.env;
    const b = boardRange(field);
    const hand = lefty ? -1 : 1;
    const cx = (b.x0 + b.x1) / 2 + (Math.random() - 0.5) * Math.min(200, b.w * 0.2);
    const half = this.p.spread[0] + Math.random() * (this.p.spread[1] - this.p.spread[0]);
    const clampX = (x) => Math.max(this.p.r + 30, Math.min(field.w - this.p.r - 30, x));
    this.pads = {
      back: { x: clampX(cx - hand * half), y: 640 + Math.random() * 200, r: this.p.r * (1 - 0.05 * this.env.stage) },
      fore: { x: clampX(cx + hand * half), y: 640 + Math.random() * 200, r: this.p.r * (1 - 0.05 * this.env.stage) },
    };
  }

  get from() { return this.pads[this.side]; }
  get to() { return this.pads[this.side === 'back' ? 'fore' : 'back']; }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (this.state === 'start') {
      if (hit) {
        const f = this.from;
        // großzügig: Die Kamera sieht den Pass erst, wenn der Ball schon unterwegs ist
        if (Math.hypot(hit.from.x - f.x, hit.from.y - f.y) > f.r * 1.7 + 160) {
          fx.text(hit.x, 160, `Aus dem ${this.side === 'back' ? 'Rückhand' : 'Vorhand'}-Feld passen!`, '#fff', 38);
          return;
        }
        this.state = 'receive';
        this.left = this.p.time / env.ramp;
        this.passAt = this.time;
        this.recv.reset();
        env.sound.blip();
      }
      return;
    }
    this.left -= dt;
    if (this.recv.update(dt, ball, this.to)) {
      const points = env.combo(15, 6, { par: 3.2, took: this.time - this.passAt + 1 });
      env.sound.pop(env.mult);
      fx.ring(this.to.x, this.to.y, env.palette[1], this.to.r * 1.6);
      fx.text(this.to.x, this.to.y - 60, `${this.side === 'back' ? 'Vorhand' : 'Rückhand'} angenommen! +${points}`, env.palette[1], 46);
      this.side = this.side === 'back' ? 'fore' : 'back';
      this.state = 'start';
      // neue Lage, aber das Feld, in dem der Ball jetzt liegt, bleibt (dort geht es weiter)
      const keep = { ...this.from };
      this.layout();
      this.pads[this.side] = keep;
      return;
    }
    if (this.left <= 0) {
      env.miss();
      env.sound.bad();
      fx.text(this.to.x, this.to.y - 60, 'Nicht angenommen', '#fff', 40);
      this.state = 'start';
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const [c0, c1] = env.palette;
    drawBoard(ctx, field, this.time);
    const f = this.from, t = this.to;
    const label = (side) => (side === 'back' ? 'Rückhand' : 'Vorhand');
    const other = this.side === 'back' ? 'fore' : 'back';
    drawZone(ctx, f, c0, this.time, this.state === 'start' ? `${label(this.side)}: Pass` : label(this.side), this.state === 'start' ? 1 : 0.4);
    drawZone(ctx, t, c1, this.time, `${label(other)}: annehmen`, this.state === 'receive' ? 1 : 0.6);
    // Weg zur Bande und zurück andeuten
    const hx = (f.x + t.x) / 2;
    ctx.save();
    ctx.setLineDash([6, 18]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(hx, 30); ctx.lineTo(t.x, t.y); ctx.stroke();
    ctx.restore();
    if (this.state === 'receive') {
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0, this.left / (this.p.time / env.ramp)) * Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.stroke();
    }
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandvr',
  board: true,
  hint: 'Mit Rückhand an die Bande, mit Vorhand annehmen – dann andersherum!',
  name: 'Rückhand – Vorhand',
  duration: 60,
  scale: [2, 4, 4],
  medals: [[130, 480, 730], [140, 560, 1140], [50, 260, 650]],
  icon: bankIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.35); ctx.lineTo(0, -r * 0.42); ctx.lineTo(r * 0.4, r * 0.35); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.4, r * 0.42, r * 0.12, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.4, r * 0.42, r * 0.12, 0, Math.PI * 2); ctx.stroke();
  }),
  create: (env) => new BankBF(env),
};

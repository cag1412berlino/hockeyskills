// Über Bande – "Zieher & Bande": Vom Startpunkt hinter der Passlinie aus Vorhand und Rückhand ziehen –
// zwei große Felder V und R liegen links und rechts davon auf derselben Höhe und bleiben die ganze Übung
// an ihrem Platz; angesagt wird immer abwechselnd das eine oder das andere. Nach den Ziehern an die Bande
// spielen, den zurückkommenden Ball annehmen und ihn dann zurück zum Startpunkt bringen. Auf höheren
// Stufen sind es mehr Zieher, die Felder liegen weiter auseinander und die Zeit für die Annahme wird knapper.
import { Fx } from './common.js';
import { tr } from '../i18n.js';
import { BankWatch, Receive, boardRange, drawBoard, drawPassLine, drawZone, mirror, PASS_Y, bankIcon } from './bank.js';

const LEVELS = {
  1: { n: 4, wide: 230, r: 96, zone: 130, time: 5 },
  2: { n: 6, wide: 290, r: 88, zone: 110, time: 4.4 },
  3: { n: 8, wide: 350, r: 80, zone: 92, time: 3.8 },
};

class BankPulls {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.watch = new BankWatch();
    this.recv = new Receive();
    this.place();
    // home: Ball zum Startpunkt · zig: V und R ziehen · pass: an die Bande · receive: annehmen
    this.state = 'home';
  }

  /** Feste Plätze: Startpunkt in der Mitte, Vorhand- und Rückhandfeld links und rechts auf gleicher Höhe. */
  place() {
    const { field, lefty, stage } = this.env;
    const b = boardRange(field);
    const r = this.p.r * (1 - 0.04 * stage);
    const cx = (b.x0 + b.x1) / 2;
    const y = Math.max(PASS_Y + r + 90, field.h - r - 110);
    const wide = Math.min(this.p.wide, (field.w - 2 * r - 60) / 2);
    const hand = lefty ? -1 : 1; // Vorhand liegt bei Rechtshändern rechts
    this.start = { x: cx, y, r: r * 0.62 };
    this.fore = { x: cx + hand * wide, y, r, fore: true };
    this.back = { x: cx - hand * wide, y, r, fore: false };
  }

  /** Neue Zieher-Reihe: abwechselnd V und R, mal mit Vorhand, mal mit Rückhand angefangen. */
  makeZig() {
    const firstFore = Math.random() < 0.5;
    this.marks = Array.from({ length: this.p.n }, (_, i) => ((i % 2 === 0) === firstFore ? this.fore : this.back));
    this.idx = 0;
    this.zigAt = this.time;
  }

  /** Ball zurück zum Startpunkt bringen lassen. */
  goHome() {
    this.state = 'home';
    this.fx.text(this.start.x, this.start.y - this.start.r - 60, 'Zurück zum Start!', '#fff', 38);
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    fx.update(dt);
    const hit = this.watch.update(dt, ball);
    if (this.state === 'home') {
      const st = this.start;
      if (ball.visible && Math.hypot(ball.x - st.x, ball.y - st.y) < st.r + 12) {
        env.sound.blip();
        fx.ring(st.x, st.y, '#ffffff', st.r * 1.8);
        this.state = 'zig';
        this.makeZig();
      }
      return;
    }
    if (this.state === 'zig') {
      const m = this.marks[this.idx];
      if (ball.visible && Math.hypot(ball.x - m.x, ball.y - m.y) < m.r + 10) {
        env.combo(1, 4);
        env.sound.pop(Math.min(5, this.idx + 1));
        fx.ring(m.x, m.y, env.palette[m.fore ? 1 : 0], m.r * 1.8);
        this.idx++;
        if (this.idx >= this.marks.length) {
          this.state = 'pass';
          fx.text(m.x, m.y - 70, 'Und jetzt an die Bande!', '#fff', 42);
        }
      }
      return;
    }
    if (this.state === 'pass') {
      if (!hit) return;
      if (hit.from.y < PASS_Y - 60) { fx.text(hit.x, 150, 'Von hinter der Linie!', '#fff', 40); return; }
      const back = mirror(hit.from, hit.x);
      const z = this.p.zone * (1 - 0.04 * env.stage);
      this.zone = { x: Math.max(z + 20, Math.min(env.field.w - z - 20, back.x)), y: Math.max(PASS_Y + z + 20, Math.min(env.field.h - z - 20, back.y)), r: z };
      this.state = 'receive';
      this.left = this.p.time / env.ramp;
      this.recv.reset();
      env.sound.blip();
      return;
    }
    // Annahme
    this.left -= dt;
    if (this.recv.update(dt, ball, this.zone)) {
      const points = env.combo(6, 6, { par: 6 + this.p.n, took: this.time - this.zigAt + 1 });
      env.sound.pop(env.mult);
      fx.ring(this.zone.x, this.zone.y, env.palette[1], this.zone.r * 1.6);
      fx.text(this.zone.x, this.zone.y - 60, `Angenommen! +${points}`, env.palette[1], 46);
      this.goHome();
      return;
    }
    if (this.left <= 0) {
      env.miss();
      env.sound.bad();
      fx.text(this.zone.x, this.zone.y - 60, 'Nicht angenommen', '#fff', 40);
      this.goHome();
    }
  }

  draw(ctx) {
    const { env } = this;
    const { field } = env;
    const [c0, c1] = env.palette;
    const T = this.time;
    drawBoard(ctx, field, T);
    drawPassLine(ctx, field, T, 'Zieher hinter der Linie');
    // Startpunkt: immer zu sehen, zum Zurückbringen hell und pulsierend
    const st = this.start;
    const home = this.state === 'home';
    drawZone(ctx, { ...st, r: st.r * (home ? 1 + 0.08 * Math.sin(T * 6) : 1) }, '#ffffff', T, home ? 'Start' : '', home ? 1 : 0.35);
    // V und R: beide immer zu sehen, das gerade angesagte groß und hell
    const now = this.state === 'zig' ? this.marks[this.idx] : null;
    for (const m of [this.fore, this.back]) {
      const on = m === now;
      const z = { ...m, r: m.r * (on ? 1 + 0.07 * Math.sin(T * 6) : 1) };
      drawZone(ctx, z, m.fore ? c1 : c0, T, on ? (m.fore ? 'Vorhand' : 'Rückhand') : '', on ? 1 : 0.4);
      ctx.save();
      ctx.globalAlpha = on ? 1 : 0.45;
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(m.r * 0.95)}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tr(m.fore ? 'Vorhand' : 'Rückhand')[0], m.x, m.y + 3); // V/R, englisch F/B
      ctx.restore();
    }
    if (this.state === 'zig') {
      // wie viele Zieher noch: kleine Punkte über dem Startpunkt
      for (let i = 0; i < this.marks.length; i++) {
        ctx.beginPath();
        ctx.arc(st.x + (i - (this.marks.length - 1) / 2) * 26, st.y - st.r - 34, 8, 0, Math.PI * 2);
        ctx.fillStyle = i < this.idx ? '#ffffff' : 'rgba(255,255,255,0.25)';
        ctx.fill();
      }
    } else if (this.state === 'pass') {
      const b = boardRange(field);
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(T * 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x0, 0, b.x1 - b.x0, 14);
      ctx.restore();
    } else if (this.state === 'receive') {
      drawZone(ctx, this.zone, c1, T, 'annehmen', 1);
      ctx.beginPath();
      ctx.arc(this.zone.x, this.zone.y, this.zone.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0, this.left / (this.p.time / env.ramp)) * Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.stroke();
    }
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bandzieher',
  board: true,
  hint: 'Vom Start aus Vorhand und Rückhand ziehen (V und R), dann an die Bande, annehmen und zurück zum Start!',
  name: 'Zieher & Bande',
  duration: 60,
  scale: [2.05, 2.8, 4],
  medals: [[120, 510, 1180], [150, 480, 1200], [180, 630, 1580]],
  icon: bankIcon((ctx, r) => {
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.45); ctx.lineTo(r * 0.1, r * 0.25); ctx.lineTo(-r * 0.25, r * 0.05); ctx.lineTo(0, -r * 0.42); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.4, r * 0.45, r * 0.1, 0, Math.PI * 2); ctx.fill();
  }),
  create: (env) => new BankPulls(env),
};

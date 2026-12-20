// Spiel "Doppelziel": Zwei Kugeln liegen dicht nebeneinander (gut eine Schlägerbreite). Man trifft sie
// abwechselnd mit kurzen, schnellen Ziehern – Vorhand, Rückhand, Vorhand … Nach der letzten kurzen
// taucht eine große Kugel weit weg auf: ganz links, ganz rechts oder (auf „Schwer“) weit vorn.
// Dorthin ein langer Zieher – und dort wartet schon das nächste Paar. Die Seite der langen ist zufällig.
// Geübt wird der Wechsel aus dem kurzen Rhythmus heraus in einen explosiven langen Zug.
import { BALL_RADIUS, SHRINK, cm } from '../engine.js';
import { glow, noGlow, text, tone } from '../ui.js';
import { Fx } from './common.js';

const LEVELS = {
  // shorts: wie viele kurze Zieher (von–bis) · sep: Abstand der beiden kurzen Kugeln (cm, Mitte zu Mitte) ·
  // r: Größe der kurzen Kugeln (cm) · far: so weit mindestens bis zur langen (cm) · life: so lange wartet
  // die lange (Sekunden, Infinity = bis sie getroffen ist) · up: lange auch weit vorn · twice: Anteil
  // doppelter langer Zieher (erst weit auf die eine, dann auf die andere Seite)
  1: { shorts: [3, 3], sep: 35, r: 11, far: 100, life: Infinity, up: false, twice: 0 },
  2: { shorts: [3, 6], sep: 35, r: 10, far: 120, life: 3.5, up: false, twice: 0 },
  3: { shorts: [4, 7], sep: 30, r: 9, far: 130, life: 2.6, up: true, twice: 0.3 },
};
const MARGIN = 120;                 // Abstand zum Feldrand
const TOP = 250, BOTTOM = 880;      // oben Platz für die Anzeige, unten für den Ball

class Doppel {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    this.pulls = 0;     // lange Zieher geschafft
    this.since = 0;     // Sekunden seit dem letzten Treffer
    this.makePair({ x: env.field.w / 2, y: 640 });
  }

  /** Neues Paar um diesen Punkt (dort, wo der Ball gerade ist). */
  makePair(at) {
    const { field } = this.env;
    const sep = cm(this.p.sep), r = cm(this.p.r) * SHRINK;
    const [lo, hi] = this.p.shorts;
    const x = Math.max(MARGIN + sep / 2 + r, Math.min(field.w - MARGIN - sep / 2 - r, at.x));
    const y = Math.max(TOP + r, Math.min(BOTTOM - r, at.y));
    this.state = 'short';
    this.pair = { x, y, sep, r, left: lo + Math.floor(Math.random() * (hi - lo + 1)), next: 0, age: 0 };
    this.long = null;
  }

  /** Wo die beiden kurzen Kugeln liegen: [links, rechts]. */
  spots() {
    const q = this.pair;
    return [{ x: q.x - q.sep / 2, y: q.y, side: -1 }, { x: q.x + q.sep / 2, y: q.y, side: 1 }];
  }

  /** Die lange Kugel: zufällig ganz links, ganz rechts oder weit vorn – mit genug Weg dorthin. */
  makeLong(from, not = null) {
    const { field } = this.env;
    const far = cm(this.p.far), r = cm(this.p.r) * SHRINK * 1.7;
    const yJit = (y) => Math.max(TOP + r, Math.min(BOTTOM - r, y + (Math.random() - 0.5) * cm(40)));
    const options = [
      { dir: 'left', x: MARGIN + r + Math.random() * cm(25), y: yJit(from.y) },
      { dir: 'right', x: field.w - MARGIN - r - Math.random() * cm(25), y: yJit(from.y) },
    ];
    if (this.p.up) options.push({ dir: 'up', x: Math.max(MARGIN + r, Math.min(field.w - MARGIN - r, from.x + (Math.random() - 0.5) * cm(60))), y: TOP + r });
    let ok = options.filter((o) => o.dir !== not && Math.hypot(o.x - from.x, o.y - from.y) >= far);
    if (!ok.length) ok = options.filter((o) => o.dir !== not).sort((a, b) => Math.hypot(b.x - from.x, b.y - from.y) - Math.hypot(a.x - from.x, a.y - from.y)).slice(0, 1);
    const o = ok[Math.floor(Math.random() * ok.length)];
    this.state = 'long';
    this.long = { ...o, r, age: 0, from: { ...from }, life: this.p.life };
    this.env.sound.tick?.();
    this.env.say?.('Lang!');
  }

  update(dt, ball) {
    const { env, fx } = this;
    this.time += dt;
    this.since += dt;
    this.look = ball.visible ? { x: ball.x, y: ball.y } : null;
    fx.update(dt);
    const touch = (t, r) => ball.visible && Math.hypot(ball.x - t.x, ball.y - t.y) < r + BALL_RADIUS;

    if (this.state === 'short') {
      const q = this.pair;
      q.age += dt;
      if (q.age < 0.25) return; // kurz aufploppen lassen
      for (const s of this.spots()) {
        if (q.next && s.side !== q.next) continue; // abwechselnd: die andere ist dran
        if (!touch(s, q.r)) continue;
        q.left--;
        q.next = -s.side;
        // kurze Zieher: Tempo zählt – Richtzeit eine gute halbe Sekunde
        const points = env.combo(2, 2.5, { par: 0.6, took: this.since });
        this.since = 0;
        env.sound.pop(Math.min(5, env.mult));
        fx.text(s.x, s.y - q.r - 30, `+${points}`, this.color(0), 36);
        fx.burst(s.x, s.y, this.color(0), 8);
        if (q.left <= 0) this.makeLong(s);
        break;
      }
      return;
    }

    const L = this.long;
    L.age += dt;
    if (L.age > 0.2 && touch(L, L.r)) {
      this.pulls++;
      // langer Zieher: viel wert, mehr je schneller er nach der letzten kurzen ankommt
      const par = 0.5 + Math.hypot(L.x - L.from.x, L.y - L.from.y) / cm(250);
      const points = env.combo(8, 3, { par, took: L.age });
      this.since = 0;
      env.sound.power?.();
      fx.burst(L.x, L.y, this.color(1), 22);
      fx.ring(L.x, L.y, this.color(1), L.r * 2.4);
      fx.text(L.x, L.y - L.r - 40, L.age < par ? `Blitz! +${points}` : `+${points}`, this.color(1), 52);
      if (this.pulls % 5 === 0) env.say?.('Starke Zieher!');
      // manchmal gleich noch einmal weit – auf eine andere Seite
      if (!L.second && Math.random() < this.p.twice) {
        this.makeLong(L, L.dir);
        this.long.second = true;
      } else this.makePair(L);
      return;
    }
    if (L.age > L.life) {
      // zu spät: neues Paar dort, wo der Ball gerade ist
      env.miss();
      env.sound.bad();
      fx.text(L.x, L.y, 'Zu spät!', '#fff', 46);
      this.since = 0;
      this.makePair(ball.visible ? ball : L.from);
    }
  }

  color(i) {
    return this.env.palette[i % this.env.palette.length];
  }

  draw(ctx) {
    const { env } = this;
    if (this.state === 'short') {
      const q = this.pair;
      const pop = Math.min(1, q.age / 0.25);
      // Verbindungslinie: hier hin und her
      const [a, b] = this.spots();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 12]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
      for (const s of [a, b]) {
        const on = !q.next || s.side === q.next;
        const r = q.r * pop * (on ? 1 + 0.06 * Math.sin(this.time * 9) : 0.85);
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fillStyle = on ? this.color(0) : tone(this.color(0), 30, 30);
        if (on) glow(ctx, this.color(0), 18);
        ctx.fill();
        noGlow(ctx);
        ctx.lineWidth = 3;
        ctx.strokeStyle = on ? '#ffffff' : 'rgba(255,255,255,0.35)';
        ctx.stroke();
      }
      // wie viele kurze noch – danach kommt die lange
      text(ctx, q.left > 1 ? `noch ${q.left}` : 'noch 1 – dann lang!', q.x, q.y + q.r + 52, 30, '#fff', 'center', 6, 600);
    } else {
      const L = this.long;
      const pop = Math.min(1, L.age / 0.2);
      // Pfeil vom letzten kurzen Ziel zur langen Kugel
      const dx = L.x - L.from.x, dy = L.y - L.from.y, d = Math.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d;
      const run = Math.min(1, L.age / 0.35);
      const sx = L.from.x + ux * 40, sy = L.from.y + uy * 40;
      const ex = sx + (L.x - ux * (L.r + 30) - sx) * run, ey = sy + (L.y - uy * (L.r + 30) - sy) * run;
      ctx.strokeStyle = this.color(1);
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.setLineDash([22, 16]);
      ctx.lineDashOffset = -this.time * 120;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.setLineDash([]);
      // die lange Kugel: groß, pulsierend
      const r = L.r * pop * (1 + 0.08 * Math.sin(this.time * 10));
      ctx.beginPath();
      ctx.arc(L.x, L.y, r, 0, Math.PI * 2);
      ctx.fillStyle = this.color(1);
      glow(ctx, this.color(1), 30);
      ctx.fill();
      noGlow(ctx);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      if (Number.isFinite(L.life)) {
        // Bogen: so lange wartet sie noch
        const left = Math.max(0, 1 - L.age / L.life);
        ctx.beginPath();
        ctx.arc(L.x, L.y, r + 14, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
      text(ctx, 'LANG!', L.x, L.dir === 'up' ? L.y + r + 50 : L.y - r - 30, 40, '#fff', 'center', 6, 700);
    }
    if (this.pulls >= 2) text(ctx, `${this.pulls} lange Zieher`, env.field.w / 2, 172, 24, '#fff', 'center', 6, 600);
    this.fx.draw(ctx, env.field);
  }
}

export default {
  id: 'doppel',
  hint: 'Kurz, kurz, kurz – zwischen den zwei Kugeln hin und her. Dann lang zur großen Kugel!',
  name: 'Doppelziel',
  duration: 60,
  scale: [0.15, 0.2, 0.25],
  medals: [[150, 490, 1060], [140, 580, 1310], [180, 710, 1610]],
  icon(ctx, r) {
    // zwei kleine Kugeln nebeneinander, Pfeil zu einer großen weit weg
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = r * 0.07;
    ctx.lineCap = 'round';
    for (const x of [-0.42, -0.18]) { ctx.beginPath(); ctx.arc(r * x, r * 0.22, r * 0.1, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(r * 0.38, -r * 0.2, r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r * 0.05, r * 0.12); ctx.lineTo(r * 0.2, -r * 0.08); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.08); ctx.lineTo(r * 0.06, -r * 0.08); ctx.moveTo(r * 0.2, -r * 0.08); ctx.lineTo(r * 0.18, r * 0.06); ctx.stroke();
  },
  create: (env) => new Doppel(env),
};

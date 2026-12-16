// Simulierte Spieler. Sie werden an zwei Stellen gebraucht:
//  - zum Vormachen: Ein Geisterball zeigt vor einer neuen Übung, was zu tun ist.
//  - zum Austarieren: tools/balance.js lässt Anfänger, mittlere und starke Spieler jede Übung
//    viele Male spielen und leitet daraus die Sterne-Schwellen ab.
//
// goals[id](spiel, ball) sagt, wo ein Spieler den Ball gerade hinhaben möchte:
// { x, y } = dorthin, null = still liegen lassen, { x, y, roll: true } = anschieben und loslassen.

import { bankShot, mirror, PASS_Y } from './games/bank.js';
import { sideOf, other, homeY } from './games/pair.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ahead = (path, idx, n = 6) => path[Math.min(path.length - 1, idx + n)];

/** Weicht aus, wenn eine Gefahr näher als `near` ist; sonst zurück zum eigentlichen Ziel. */
function flee(ball, dangers, near, field, otherwise) {
  let worst = null, d = near;
  for (const q of dangers) {
    const dq = dist(q, ball);
    if (dq < d) { d = dq; worst = q; }
  }
  if (!worst) return otherwise;
  const k = 170 / (d || 1);
  return {
    x: Math.max(60, Math.min(field.w - 60, ball.x + (ball.x - worst.x) * k + (field.w / 2 - ball.x) * 0.2)),
    y: Math.max(200, Math.min(field.h - 60, ball.y + (ball.y - worst.y) * k + (580 - ball.y) * 0.2)),
  };
}

/**
 * Zu zweit: Ein simulierter Ball wird abwechselnd von beiden Seiten gespielt. Liegt er auf einer Seite,
 * rollt er zur anderen – so, dass er unterwegs durch den Punkt `via` läuft (oder zum Ziel `to`).
 * Liegt er in der Mitte, wird er zur nächsten Seite geführt.
 */
function pairPass(g, ball, { via = null, to = null } = {}) {
  const { field } = g.env;
  if (g.watch.flying) return null;
  const s = sideOf(field, ball.y);
  if (!s) return { x: ball.x, y: homeY(field, ball.y < field.h / 2 ? 'oben' : 'unten') };
  const ty = to?.y ?? homeY(field, other(s));
  let tx = to?.x ?? ball.x;
  if (via && Math.abs(via.y - ball.y) > 1) tx = ball.x + ((via.x - ball.x) * (ty - ball.y)) / (via.y - ball.y);
  // zu schräg (der Pass ginge ins Aus): erst auf der eigenen Seite unter das Ziel führen
  if (via && (tx < 50 || tx > field.w - 50 || Math.abs(tx - ball.x) > field.w * 0.45)) return { x: via.x, y: homeY(field, s) };
  return { x: Math.max(50, Math.min(field.w - 50, tx)), y: ty, roll: true };
}

/**
 * Die Spiele zu zweit rechnen in einem gedrehten Feld (siehe sideways in pair.js): Ball hinein-,
 * Ziel zurückrechnen.
 */
const turned = (fn) => (g, ball) => (g.inner ? g.toScreen(fn(g.inner, g.toVirtual(ball))) : fn(g, ball));

export const goals = {
  pairtor: turned((g, ball) => {
    return pairPass(g, ball, { via: { x: g.gx, y: g.env.field.h / 2 } });
  }),
  pairwaechter: turned((g, ball) => {
    // dort hinüber, wo gerade am wenigsten Wächter sind
    const { w } = g.env.field;
    let best = ball.x, far = -1;
    for (let x = 80; x <= w - 80; x += 40) {
      const d = Math.min(...g.guards.map((q) => Math.abs(q.x + q.dir * q.speed * 0.6 - x)));
      if (d > far) { far = d; best = x; }
    }
    return pairPass(g, ball, { via: { x: best, y: g.env.field.h / 2 } });
  }),
  pairansage: turned((g, ball) => {
    const gate = g.gates(sideOf(g.env.field, ball.y)).find((q) => q.id === g.want);
    return pairPass(g, ball, { via: gate && { x: gate.x, y: g.env.field.h / 2 } });
  }),
  pairballons: turned((g, ball) => {
    const b = [...g.balloons].sort((p, q) => Math.abs(p.x - ball.x) - Math.abs(q.x - ball.x))[0];
    return pairPass(g, ball, { via: b });
  }),
  pairmalen: turned((g, ball) => {
    // durch die Spalte mit den meisten noch weißen Kästchen
    let col = 0, most = -1;
    for (let c = 0; c < g.cols; c++) {
      let n = 0;
      for (let r = 0; r < g.rows; r++) if (!g.painted.has(r * g.cols + c)) n++;
      if (n > most) { most = n; col = c; }
    }
    return pairPass(g, ball, { via: { x: g.box.x + (col + 0.5) * g.cw, y: g.env.field.h / 2 } });
  }),
  pairlande: turned((g, ball) => {
    if (g.left > 0 && g.zone) return g.zone; // drüben: in den Kreis führen und anhalten
    return pairPass(g, ball, { to: g.zone && g.zone.side !== sideOf(g.env.field, ball.y) ? g.zone : null });
  }),
  pairrally: turned((g, ball) => {
    if (g.state === 'catch') return null; // ruhig annehmen
    return pairPass(g, ball);
  }),
  pairkartoffel: turned((g, ball) => {
    return pairPass(g, ball);
  }),
  malen(g, ball) {
    // zum nächsten noch leeren Kästchen (während das fertige Bild steht: liegen lassen)
    if (g.reveal > 0) return null;
    let best = null, bd = Infinity;
    for (let key = 0; key < g.cols * g.rows; key++) {
      if (g.painted.has(key)) continue;
      const p = { x: g.box.x + ((key % g.cols) + 0.5) * g.cw, y: g.box.y + (Math.floor(key / g.cols) + 0.5) * g.ch };
      const d = dist(p, ball);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  },
  doppel(g, ball) {
    // kurz: die Kugel, die dran ist (am Anfang die nähere); lang: die große Kugel
    if (g.state === 'long') return g.long;
    const s = g.spots().filter((q) => !g.pair.next || q.side === g.pair.next);
    return s.sort((a, b) => dist(a, ball) - dist(b, ball))[0];
  },
  bricks(g) {
    // das Brett unter die Kugel schieben (leicht vorhalten, wohin sie fliegt)
    return { x: g.puck.x + g.puck.vx * 60, y: g.padY + 40 };
  },
  targets(g, ball) {
    if (g.stops.zones.length) return null; // nach dem Treffer kurz liegen lassen
    const t = g.targets.find((x) => x.kind === 'clock') ?? g.targets.filter((x) => x.kind !== 'bomb').sort((a, b) => dist(a, ball) - dist(b, ball))[0];
    return t ?? null;
  },
  cloud(g, ball) {
    if (g.stops.zones.length || !g.target) return null;
    const t = g.target, c = g.cloud;
    // Liegt die Wolke auf dem direkten Weg, außen herum.
    const len = dist(t, ball) || 1;
    const ux = (t.x - ball.x) / len, uy = (t.y - ball.y) / len;
    const along = (c.x - ball.x) * ux + (c.y - ball.y) * uy;
    const side = (c.x - ball.x) * -uy + (c.y - ball.y) * ux;
    if (along > 0 && along < len && Math.abs(side) < c.base * 1.6) {
      const s = side > 0 ? -1 : 1;
      return { x: c.x + -uy * s * c.base * 2.1, y: c.y + ux * s * c.base * 2.1 };
    }
    return t;
  },
  rain(g, ball) {
    // die Stelle in der Zone, die am weitesten von allem entfernt ist, was gleich ankommt
    const W = g.env.field.w;
    let best = ball.x, bestScore = -Infinity;
    for (let x = 60; x <= W - 60; x += 30) {
      let clear = 1e9;
      for (const it of g.items) {
        if (it.kind !== 'block' || it.y > 900 || it.y < 240) continue;
        clear = Math.min(clear, Math.max(0, Math.abs(x - it.x) - it.w / 2));
      }
      const score = Math.min(clear, 160) - Math.abs(x - ball.x) * 0.15;
      if (score > bestScore) { bestScore = score; best = x; }
    }
    return { x: best, y: 790 };
  },
  dodge: (g, ball) => flee(ball, g.hazards.filter((h) => h.wait <= 0), 210, g.env.field, g.power ?? g.star),
  chase: (g, ball) => flee(ball, g.safe > 0 || g.frozen > 0 ? [] : g.chasers, 230, g.env.field, g.ice ?? g.star),
  line(g, ball) {
    // Stopp-Punkt mitnehmen (Extrapunkte): dort kurz anhalten
    if (!g.stopDone && g.idx >= g.stopAt - 6 && g.idx <= g.stopAt + 4) return dist(ball, g.path[g.stopAt]) > 25 ? g.path[g.stopAt] : null;
    const next = ahead(g.path, g.idx, 7);
    if (g.obstacles.some((o) => dist(o, next) < 120)) return null; // Stachelball abwarten
    return g.stopDone || g.idx > g.stopAt ? next : g.path[Math.min(g.stopAt, g.idx + 7)];
  },
  slalom(g, ball) {
    // durch die Mitte des nächsten Tors hindurch auf die andere Seite
    const gate = g.target(ball);
    if (!gate) return null;
    const [a, b] = g.posts(gate);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const ang = g.angle(gate), dx = Math.cos(ang), dy = Math.sin(ang);
    const side = (ball.x - mx) * dx + (ball.y - my) * dy;
    return { x: mx - Math.sign(side || -1) * dx * 70, y: my - Math.sign(side || -1) * dy * 70 };
  },
  run(g, ball) {
    if (!g.screen) return null;
    // Punkt auf der Bahn, der ein Stück vor dem Ball liegt und möglichst auf Höhe 620 bleibt.
    let best = null, score = Infinity;
    for (let i = 1; i < g.screen.length; i++) {
      const a = g.screen[i - 1], b = g.screen[i];
      for (let t = 0; t <= 1; t += 0.2) {
        const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        const s = Math.abs(p.y - 620) + dist(p, ball) * 0.3;
        if (s < score) { score = s; best = p; }
      }
    }
    // Hindernissen auf der Bahn weicht der Bot zur freien Seite aus.
    for (const it of g.items ?? []) {
      if (it.kind !== 'block' || !best) continue;
      const y = g.scroll - it.d;
      if (y > best.y - 320 && y < best.y + 60 && Math.abs(best.x - it.x) < it.w / 2 + 50) best = { x: it.gapX, y: best.y };
    }
    return best;
  },
  wire: (g) => (g.running ? ahead(g.path, g.idx, 5) : g.path[g.from]),
  eight: (g) => g.seq[g.next],
  spotlight: (g) => ({ x: g.x, y: g.y }),
  trace: (g) => (g.running ? ahead(g.path, g.idx, 6) : g.path[0]),
  pendulum: (g) => g.pads()[g.active],
  taps(g) {
    // immer auf die Seite, auf der der Ball zuletzt nicht war
    const { x, y, a, gap } = g.now;
    const s = (g.side === 1 ? -1 : 1) * (gap + 45);
    return { x: x - Math.sin(a) * s, y: y + Math.cos(a) * s };
  },
  rhythm(g) {
    const n = g.notes.reduce((a, c) => (!a || c.y > a.y ? c : a), null);
    return n ? { x: g.lanes[n.lane], y: 790 } : null;
  },
  stop: (g) => (g.state === 'stop' ? null : g.star),
  spot: (g, ball) => (g.target && dist(g.target, ball) > g.target.rings[0] * 0.5 ? g.target : null),
  roll(g, ball) {
    if (g.state === 'load') return dist(g.start, ball) > 20 ? g.start : null;
    if (g.state === 'aim') return { x: g.target.x, y: g.target.y, roll: true };
    return null;
  },
  // ----- Über Bande: hinter die Passlinie, dann so an die Bande spielen, dass der Ball zurückkommt -----
  bandtor(g, ball) {
    if (g.watch.passing) return null;
    if (ball.y < PASS_Y + 60) return { x: ball.x, y: PASS_Y + 180 };
    return bankShot(ball, mirror(ball, g.now().x));
  },
  bandvr(g, ball) {
    if (g.state === 'receive' || g.watch.passing) return dist(ball, g.to) > g.to.r * 0.5 ? g.to : null;
    if (dist(ball, g.from) > g.from.r * 0.6) return g.from;
    return bankShot(ball, g.to);
  },
  banddreieck(g, ball) {
    if (g.state === 'receive' || g.watch.passing) return dist(ball, g.to) > g.to.r * 0.5 ? g.to : null;
    if (g.state === 'pull') return g.from;
    if (dist(ball, g.from) > g.from.r * 0.6) return g.from;
    return bankShot(ball, g.to);
  },
  bandzieher(g, ball) {
    if (g.state === 'home') return g.start;
    if (g.state === 'zig') return g.marks[g.idx];
    if (g.state === 'receive') return dist(ball, g.zone) > g.zone.r * 0.4 ? g.zone : null;
    if (g.watch.passing) return null;
    if (ball.y < PASS_Y + 60) return { x: ball.x, y: PASS_Y + 180 };
    return bankShot(ball, { x: ball.x, y: ball.y });
  },
  bandstopp(g, ball) {
    if (g.circle) return dist(ball, g.circle) > 12 ? g.circle : null;
    if (g.watch.passing) return null;
    if (ball.y < PASS_Y + 60) return { x: ball.x, y: PASS_Y + 200 };
    return bankShot(ball, { x: ball.x, y: ball.y });
  },
  bandwinkel(g, ball) {
    if (g.state === 'fly' || g.watch.passing) return null;
    if (dist(ball, g.start) > g.start.r * 0.6) return g.start;
    return bankShot(ball, g.target);
  },
  bandserie(g, ball) {
    if (g.watch.passing) return null;
    if (ball.y < PASS_Y + 60) return { x: ball.x, y: PASS_Y + 170 };
    return bankShot(ball, { x: Math.max(200, Math.min(g.env.field.w - 200, ball.x)), y: ball.y });
  },
  banddoppel(g, ball) {
    if (g.state === 'run') return g.watch.passing ? null : dist(ball, g.zone) > g.zone.r * 0.4 ? g.zone : null;
    if (g.watch.passing) return null;
    if (ball.y < PASS_Y + 60) return { x: ball.x, y: PASS_Y + 180 };
    return bankShot(ball, g.zone);
  },
  bandfelder(g, ball) {
    if (g.watch.passing) return null;
    if (ball.y < PASS_Y + 60) return { x: ball.x, y: PASS_Y + 180 };
    return bankShot(ball, mirror(ball, g.fields()[g.call].cx));
  },
  bandhart(g, ball) {
    if (g.watch.passing) return null;
    if (ball.y < PASS_Y + 60) return { x: ball.x, y: PASS_Y + 160 };
    // hart: weit zurückrollen lassen (mehr Schwung), mit Gefühl: kurz
    const back = g.mode === 'hard' ? g.env.field.h - 40 : ball.y;
    return bankShot(ball, { x: ball.x, y: back });
  },
  bandduell(g, ball) {
    if (g.watch.passing || g.state === 'cross') return null;
    if (ball.y < PASS_Y + 60) return { x: ball.x, y: PASS_Y + 180 };
    const w = g.env.field.w;
    return bankShot(ball, { x: ball.x < w / 2 ? w * 0.72 : w * 0.28, y: 760 });
  },
  tricks(g) {
    if (g.state === 'show') return null;
    return g.state === 'ready' ? g.path[0] : ahead(g.path, g.idx, 9);
  },
};

// Drei Könnensstufen: Höchsttempo (Einheiten/s), Reaktionszeit (s), Zielungenauigkeit (Einheiten)
export const SKILLS = {
  beginner: { speed: 330, react: 0.5, noise: 45 },
  medium: { speed: 520, react: 0.32, noise: 26 },
  strong: { speed: 760, react: 0.2, noise: 12 },
};

const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.58;

/** Ein simulierter Spieler, der den Ball mit begrenztem Tempo und Können zu seinen Zielen bewegt. */
/** Wie viel Schwung der Ball beim Abprall an der Bande behält (simuliert). */
const BOUNCE = 0.75;

export class Bot {
  constructor(skill = SKILLS.medium, start = { x: 500, y: 600 }) {
    this.skill = skill;
    this.ball = { x: start.x, y: start.y, vx: 0, vy: 0, visible: true };
    this.aim = null;      // worauf der Spieler gerade zielt (mit Reaktionsverzug und Ungenauigkeit)
    this.thinkIn = 0;
    this.rolling = false; // der Ball rollt frei aus (Zielrollen)
  }

  step(dt, goal) {
    const b = this.ball, s = this.skill;
    if (this.rolling) {
      // frei rollender Ball: bremst gleichmäßig ab
      const v = Math.hypot(b.vx, b.vy);
      const nv = Math.max(0, v - 320 * dt);
      if (nv === 0) { this.rolling = false; b.vx = b.vy = 0; this.aim = null; this.thinkIn = 0.6; return b; }
      b.vx *= nv / v; b.vy *= nv / v;
      b.x += b.vx * dt; b.y += b.vy * dt;
      // Bande: Der Ball prallt ab und verliert dabei etwas Schwung
      if (this.wall != null && b.y < this.wall && b.vy < 0) {
        b.y = this.wall + (this.wall - b.y);
        b.vy = -b.vy * BOUNCE;
        b.vx *= BOUNCE;
      }
      return b;
    }
    this.thinkIn -= dt;
    if (this.thinkIn <= 0) {
      this.thinkIn = s.react;
      this.aim = goal && { x: goal.x + gauss() * s.noise, y: goal.bank ? goal.y : goal.y + gauss() * s.noise, roll: goal.roll, bank: goal.bank };
    }
    let tx = 0, ty = 0;
    if (this.aim) {
      const d = dist(this.aim, b);
      if (this.aim.roll) {
        // Anschieben: so viel Schwung, dass der Ball ungefähr im Ziel ausrollt.
        // Über Bande: Weg bis zur Bande plus Rückweg (der nach dem Abprall mit weniger Schwung läuft).
        const back = this.aim.bank ? dist(this.aim, this.aim.bank) / (BOUNCE * BOUNCE) : 0;
        this.wall = this.aim.bank ? this.aim.y : null;
        const v = Math.sqrt(2 * 320 * (d + back)) * (1 + (gauss() * s.noise) / 250);
        b.vx = ((this.aim.x - b.x) / d) * v;
        b.vy = ((this.aim.y - b.y) / d) * v;
        this.rolling = true;
        return b;
      }
      const v = Math.min(s.speed, d * 6); // kurz vor dem Ziel abbremsen
      if (d > 1) { tx = ((this.aim.x - b.x) / d) * v; ty = ((this.aim.y - b.y) / d) * v; }
    }
    const k = Math.min(1, 9 * dt);
    b.vx += (tx - b.vx) * k;
    b.vy += (ty - b.vy) * k;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    return b;
  }
}

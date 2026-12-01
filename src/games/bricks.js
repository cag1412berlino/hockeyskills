// Spiel "Klötze": Von oben rücken Reihen bunter Klötze herunter. Eine Kugel springt durchs Feld und
// zerschlägt sie. Unten liegt ein Brett – es folgt dem Hockeyball: Wer den Ball nach links und rechts
// führt, schiebt das Brett unter die Kugel und spielt sie wieder nach oben.
// Fällt die Kugel unten heraus oder erreicht ein Klotz das Brett, kostet das ein Leben.
// Ab "Mittel" gibt es harte Klötze (zwei Treffer). Weiße Sternklötze bringen doppelte Punkte und machen
// die Kugel kurz zur Feuerkugel, die durch alles durchschlägt. (Weiß statt Gold: Gold läge bei einem
// gelben Ball zu nah an der Ballfarbe.)
import { text, tone, star } from '../ui.js';
import { Fx } from './common.js';

const LEVELS = {
  //   Tempo der Kugel, Brettbreite, wie schnell die Klötze sinken, Startreihen,
  //   Aufwärmen: Anfangstempo (Anteil) und Sekunden, bis das volle Tempo erreicht ist
  //   Leicht bleibt immer gleich langsam (steady) und zeigt, wo die Kugel landet (aim)
  1: { speed: 400, pad: 340, sink: 8, rows: 2, hard: 0, golden: 0.05, warm: 0.5, warmFor: 1, steady: true, aim: true },
  2: { speed: 540, pad: 240, sink: 12, rows: 3, hard: 0.18, golden: 0.07, warm: 0.6, warmFor: 20 },
  3: { speed: 660, pad: 190, sink: 16, rows: 3, hard: 0.3, golden: 0.08, warm: 0.75, warmFor: 12 },
};
const TOP = 160;        // direkt unter der Kopfzeile (Herzen und Zielwert stehen bei diesem Spiel oben in der Zeile)
const BRICK_H = 56;
const GAP = 10;
const R = 20;           // Radius der Kugel
const FIRE_SECONDS = 4;

class Bricks {
  constructor(env) {
    this.env = env;
    this.p = LEVELS[env.level];
    this.time = 0;
    this.fx = new Fx();
    const { field } = env;
    this.padY = field.h - 110;                 // Oberkante des Bretts
    this.pad = { x: field.w / 2, w: this.p.pad };
    this.cols = Math.max(4, Math.floor((field.w - 60) / 170));
    this.bw = (field.w - 60 - GAP * (this.cols - 1)) / this.cols;
    this.bricks = [];
    this.rows = 0;
    this.fire = 0;
    this.wait = 0;        // Sekunden, bis die Kugel nach einem Verlust wieder startet
    this.broken = 0;
    for (let i = 0; i < this.p.rows; i++) this.addRow(TOP + (this.p.rows - 1 - i) * (BRICK_H + GAP));
    this.warmT = 0;     // Sekunden seit dem Start (oder seit dem letzten verlorenen Leben, dann halb zurück)
    this.serve();
  }

  /** Neue Reihe Klötze auf Höhe y (Standard: ganz oben). */
  addRow(y = TOP) {
    const { p, env } = this;
    const color = env.palette[this.rows % env.palette.length];
    for (let c = 0; c < this.cols; c++) {
      // ab und zu eine Lücke, damit die Reihen nicht wie eine Wand aussehen
      if (Math.random() < 0.12) continue;
      const roll = Math.random();
      const kind = roll < p.golden ? 'gold' : roll < p.golden + p.hard ? 'hard' : 'plain';
      this.bricks.push({ x: 30 + c * (this.bw + GAP), y, w: this.bw, h: BRICK_H, color, kind, hp: kind === 'hard' ? 2 : 1, hit: 0 });
    }
    this.rows++;
  }

  /** Kugel liegt auf dem Brett und startet schräg nach oben. */
  serve() {
    const a = -Math.PI / 2 + (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.3);
    this.puck = { x: this.pad.x, y: this.padY - R - 4, vx: Math.cos(a), vy: Math.sin(a) };
    this.wait = this.time < 1 ? 2 : 1.4; // am Anfang länger Zeit, um sich hinzustellen
  }

  /** Aufwärmen: Die Kugel startet langsam und wird erst nach und nach schneller. */
  get warm() {
    const { warm, warmFor, steady } = this.p;
    if (steady) return warm;
    const k = Math.min(1, this.warmT / warmFor);
    return warm + (1 - warm) * k * k * (3 - 2 * k);
  }

  lose(str) {
    const { env, fx } = this;
    env.sound.bad();
    env.miss();
    env.shake(18);
    fx.flash(0.35);
    fx.text(this.pad.x, this.padY - 90, str);
    env.loseLife();
    this.warmT *= 0.5; // nach einem Fehler wieder etwas langsamer
  }

  update(dt, ball) {
    const { env, p, fx, pad } = this;
    const { field } = env;
    this.time += dt;
    if (this.wait <= 0) this.warmT += dt;
    this.fire = Math.max(0, this.fire - dt);
    fx.update(dt);
    for (const b of this.bricks) b.hit = Math.max(0, b.hit - dt * 4);

    // Das Brett folgt dem Hockeyball (nur seitlich)
    if (ball.visible) pad.x += (Math.max(pad.w / 2 + 10, Math.min(field.w - pad.w / 2 - 10, ball.x)) - pad.x) * Math.min(1, 18 * dt);

    // Klötze sinken, oben kommt Nachschub
    const ramp = p.steady ? 1 : env.ramp; // Leicht wird nicht schneller
    const sink = p.sink * ramp * this.warm * dt;
    for (const b of this.bricks) b.y += sink;
    // Nachschub: sobald über der obersten Reihe Platz für eine weitere ist (nie höher als die Oberkante)
    const top = this.bricks.reduce((m, b) => Math.min(m, b.y), Infinity);
    if (top >= TOP + BRICK_H + GAP) this.addRow(Number.isFinite(top) ? Math.max(TOP, top - BRICK_H - GAP) : TOP);
    // Ein Klotz hat das Brett erreicht: Leben weg, die untersten Reihen verschwinden
    const low = this.bricks.reduce((m, b) => Math.max(m, b.y + b.h), 0);
    if (low > this.padY - 30) {
      for (const b of this.bricks.filter((q) => q.y + q.h > this.padY - 260)) fx.burst(b.x + b.w / 2, b.y + b.h / 2, b.color, 8);
      this.bricks = this.bricks.filter((q) => q.y + q.h <= this.padY - 260);
      this.lose('Zu tief!');
    }

    const k = this.puck;
    if (this.wait > 0) {
      // Kugel liegt auf dem Brett und wartet kurz
      this.wait -= dt;
      k.x = pad.x; k.y = this.padY - R - 4;
      return;
    }
    // In kleinen Schritten bewegen, damit die Kugel durch nichts hindurchfliegt
    const speed = p.speed * ramp * this.warm * (this.fire > 0 ? 1.15 : 1);
    let left = speed * dt;
    while (left > 0) {
      const step = Math.min(left, 10);
      left -= step;
      k.x += k.vx * step; k.y += k.vy * step;
      // Wände
      if (k.x < R) { k.x = R; k.vx = Math.abs(k.vx); }
      if (k.x > field.w - R) { k.x = field.w - R; k.vx = -Math.abs(k.vx); }
      if (k.y < TOP - 20 + R) { k.y = TOP - 20 + R; k.vy = Math.abs(k.vy); }
      // Brett: Je weiter außen die Kugel aufkommt, desto schräger fliegt sie weg
      if (k.vy > 0 && k.y + R >= this.padY && k.y + R <= this.padY + 34 && Math.abs(k.x - pad.x) <= pad.w / 2 + R * 0.6) {
        const off = Math.max(-1, Math.min(1, (k.x - pad.x) / (pad.w / 2)));
        const a = -Math.PI / 2 + off * 1.05;
        k.vx = Math.cos(a); k.vy = Math.sin(a);
        k.y = this.padY - R;
        env.sound.tick?.();
        fx.ring(k.x, this.padY, '#ffffff', 70);
      }
      // Klötze
      for (const b of this.bricks) {
        const nx = Math.max(b.x, Math.min(b.x + b.w, k.x)), ny = Math.max(b.y, Math.min(b.y + b.h, k.y));
        const dx = k.x - nx, dy = k.y - ny;
        if (dx * dx + dy * dy > R * R) continue;
        if (this.fire <= 0) {
          // abprallen: an der Seite, an der die Kugel am wenigsten tief steckt
          if (Math.abs(dx) > Math.abs(dy)) k.vx = Math.sign(dx || k.vx) * Math.abs(k.vx);
          else k.vy = Math.sign(dy || -k.vy) * Math.abs(k.vy);
        }
        this.strike(b);
        if (this.fire <= 0) break;
      }
      this.bricks = this.bricks.filter((b) => b.hp > 0);
      // unten heraus
      if (k.y - R > field.h + 20) { this.lose('Daneben!'); this.serve(); return; }
    }
    // nie ganz flach fliegen (sonst dauert es ewig, bis die Kugel wieder unten ist)
    if (Math.abs(k.vy) < 0.28) { k.vy = 0.28 * Math.sign(k.vy || 1); const n = Math.hypot(k.vx, k.vy); k.vx /= n; k.vy /= n; }
  }

  /**
   * Wo die Kugel unten ankommt: Weg mit Abprallern an Wänden und Klötzen bis zur Höhe des Bretts.
   * Liefert die Eckpunkte des Wegs (der letzte ist der Landepunkt) oder null.
   */
  path() {
    const { field } = this.env;
    const k = { ...this.puck };
    const pts = [{ x: k.x, y: k.y }];
    for (let i = 0; i < 600; i++) {
      k.x += k.vx * 10; k.y += k.vy * 10;
      let turned = false;
      if (k.x < R) { k.x = R; k.vx = Math.abs(k.vx); turned = true; }
      if (k.x > field.w - R) { k.x = field.w - R; k.vx = -Math.abs(k.vx); turned = true; }
      if (k.y < TOP - 20 + R) { k.y = TOP - 20 + R; k.vy = Math.abs(k.vy); turned = true; }
      if (this.fire <= 0) {
        for (const b of this.bricks) {
          const nx = Math.max(b.x, Math.min(b.x + b.w, k.x)), ny = Math.max(b.y, Math.min(b.y + b.h, k.y));
          const dx = k.x - nx, dy = k.y - ny;
          if (dx * dx + dy * dy > R * R) continue;
          if (Math.abs(dx) > Math.abs(dy)) k.vx = Math.sign(dx || k.vx) * Math.abs(k.vx);
          else k.vy = Math.sign(dy || -k.vy) * Math.abs(k.vy);
          turned = true;
          break;
        }
      }
      if (turned) pts.push({ x: k.x, y: k.y });
      if (k.vy > 0 && k.y + R >= this.padY) { pts.push({ x: k.x, y: this.padY - R }); return pts; }
    }
    return null;
  }

  /** Leicht: gestrichelte Linie von der Kugel bis dorthin, wo sie landet, und eine Markierung am Brett. */
  drawAim(ctx) {
    const pts = this.path();
    if (!pts) return;
    const end = pts[pts.length - 1];
    ctx.save();
    ctx.setLineDash([14, 12]);
    ctx.lineDashOffset = -this.time * 40;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    // Landepunkt: Ring über dem Brett und ein Pfeil nach unten
    const pulse = 1 + 0.12 * Math.sin(this.time * 8);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(end.x, this.padY - R, R * 1.5 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(end.x - 16, this.padY + 40);
    ctx.lineTo(end.x + 16, this.padY + 40);
    ctx.lineTo(end.x, this.padY + 62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Die Kugel trifft einen Klotz. */
  strike(b) {
    const { env, fx } = this;
    b.hp -= this.fire > 0 ? 2 : 1;
    b.hit = 1;
    if (b.hp > 0) { env.sound.tick?.(); return; }
    this.broken++;
    const golden = b.kind === 'gold';
    const points = env.combo(golden ? 12 : b.kind === 'hard' ? 9 : 6, 3);
    env.sound.pop(Math.min(5, env.mult + (golden ? 2 : 0)));
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    fx.text(cx, cy, `+${points}`, '#fff', golden ? 54 : 40);
    fx.burst(cx, cy, golden ? '#ffffff' : b.color, golden ? 26 : 14);
    if (golden) {
      this.fire = FIRE_SECONDS;
      env.sound.power();
      env.banner('Feuerkugel!');
      env.shake(8);
    }
  }

  draw(ctx) {
    const { env, pad } = this;
    const { field } = env;
    const fire = env.palette[3]; // Farbe der Feuerkugel und der Sternklötze
    // Klötze: volle Farbfläche mit hellem Rand; harte mit Doppelrand, goldene mit Stern
    for (const b of this.bricks) {
      const pop = 1 + 0.08 * b.hit;
      const w = b.w * pop, h = b.h * pop, x = b.x - (w - b.w) / 2, y = b.y - (h - b.h) / 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 12);
      ctx.fillStyle = b.kind === 'gold' ? '#ffffff' : tone(b.color, b.hp > 1 ? 34 : 50);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = b.kind === 'gold' ? fire : tone(b.color, 78);
      ctx.stroke();
      if (b.kind === 'hard' && b.hp > 1) {
        ctx.beginPath();
        ctx.roundRect(x + 10, y + 10, w - 20, h - 20, 6);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (b.kind === 'gold') star(ctx, b.x + b.w / 2, b.y + b.h / 2, 17, fire, this.time * 2);
    }
    // Brett: weiß (weißes Licht stört die Ballerkennung nicht), mit einer Kerbe als Mitte
    ctx.beginPath();
    ctx.roundRect(pad.x - pad.w / 2, this.padY, pad.w, 26, 13);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    if (this.p.aim) this.drawAim(ctx);
    // Kugel, als Feuerkugel mit Schweif
    const k = this.puck;
    if (this.fire > 0) {
      for (let i = 1; i <= 4; i++) {
        ctx.globalAlpha = 0.5 - i * 0.1;
        ctx.beginPath();
        ctx.arc(k.x - k.vx * i * 18, k.y - k.vy * i * 18, R * (1 - i * 0.14), 0, Math.PI * 2);
        ctx.fillStyle = fire;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(k.x, k.y, R, 0, Math.PI * 2);
    ctx.fillStyle = this.fire > 0 ? fire : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = this.fire > 0 ? '#ffffff' : env.palette[1];
    ctx.stroke();
    if (this.fire > 0) text(ctx, `Feuerkugel · ${Math.ceil(this.fire)}`, field.w / 2, this.padY + 70, 30, '#fff', 'center', 0, 600);
    this.fx.draw(ctx, field);
  }
}

export default {
  id: 'bricks',
  hint: 'Schieb das Brett mit dem Ball unter die Kugel und zerschlag die Klötze!',
  name: 'Klötze',
  kpi: 'Klötze',
  compactHud: true,
  kpiGoal: [15, 35, 45],
  duration: 60,
  lives: 3,
  scale: 0.55,
  medals: [[30, 50, 100], [220, 560, 900], [310, 650, 1010]],
  icon(ctx, r) {
    // drei Klötze oben, Kugel, Brett unten
    ctx.strokeStyle = '#fff';
    ctx.fillStyle = '#fff';
    ctx.lineWidth = r * 0.055;
    ctx.lineJoin = 'round';
    for (const x of [-0.46, -0.13, 0.2]) {
      ctx.beginPath();
      ctx.roundRect(x * r, -r * 0.46, r * 0.26, r * 0.18, r * 0.04);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(r * 0.1, -r * 0.02, r * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-r * 0.3, r * 0.34, r * 0.6, r * 0.1, r * 0.05); ctx.fill();
  },
  create: (env) => new Bricks(env),
};

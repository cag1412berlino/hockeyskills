// Spiel "Klötze": Von oben rücken Reihen bunter Klötze herunter. Eine Kugel springt durchs Feld und
// zerschlägt sie. Unten liegt ein Brett – es folgt dem Hockeyball: Wer den Ball nach links und rechts
// führt, schiebt das Brett unter die Kugel und spielt sie wieder nach oben.
// Fällt die Kugel unten heraus oder erreicht ein Klotz das Brett, kostet das ein Leben.
// Ab "Mittel" gibt es harte Klötze (zwei Treffer). Weiße Sternklötze bringen doppelte Punkte und machen
// die Kugel kurz zur Feuerkugel, die durch alles durchschlägt. (Weiß statt Gold: Gold läge bei einem
// gelben Ball zu nah an der Ballfarbe.)
import { text, tone, star } from '../ui.js';
import { Fx } from './common.js';
import { drawSprite } from '../sprites.js';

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
const INK = '#1b2140';
const STEP = 2;         // feste Schrittweite der Kugel (Feldeinheiten)

/**
 * Ein Schritt der Kugel mit Abprallern an Wänden und Klötzen – gemeinsam für Spiel und Ziellinie.
 * Liefert die berührten Klötze (die Feuerkugel schlägt durch alle durch). skip = Klötze, die nicht mehr da sind.
 */
function stepPuck(k, field, bricks, fire, skip = null, sunk = 0) {
  k.x += k.vx * STEP; k.y += k.vy * STEP;
  let turned = false;
  if (k.x < R) { k.x = R; k.vx = Math.abs(k.vx); turned = true; }
  if (k.x > field.w - R) { k.x = field.w - R; k.vx = -Math.abs(k.vx); turned = true; }
  if (k.y < TOP - 20 + R) { k.y = TOP - 20 + R; k.vy = Math.abs(k.vy); turned = true; }
  const hits = [];
  for (const b of bricks) {
    if (skip?.has(b)) continue;
    const by = b.y + sunk; // Vorhersage: so weit sind die Klötze bis dahin gesunken
    const nx = Math.max(b.x, Math.min(b.x + b.w, k.x)), ny = Math.max(by, Math.min(by + b.h, k.y));
    const dx = k.x - nx, dy = k.y - ny;
    if (dx * dx + dy * dy > R * R) continue;
    hits.push(b);
    if (fire) continue;
    // abprallen: an der Seite, an der die Kugel am wenigsten tief steckt
    if (Math.abs(dx) > Math.abs(dy)) k.vx = Math.sign(dx || k.vx) * Math.abs(k.vx);
    else k.vy = Math.sign(dy || -k.vy) * Math.abs(k.vy);
    turned = true;
    break;
  }
  // nie ganz flach fliegen (sonst dauert es ewig, bis die Kugel wieder unten ist)
  if (turned && Math.abs(k.vy) < 0.28) { k.vy = 0.28 * Math.sign(k.vy || 1); const n = Math.hypot(k.vx, k.vy); k.vx /= n; k.vy /= n; }
  return hits;
}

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
    // In festen kleinen Schritten bewegen: so fliegt die Kugel durch nichts hindurch, und die
    // Vorhersage (Ziellinie) rechnet exakt dieselben Schritte wie das Spiel.
    const speed = p.speed * ramp * this.warm * (this.fire > 0 ? 1.15 : 1);
    this.carry = (this.carry || 0) + speed * dt;
    while (this.carry >= STEP) {
      this.carry -= STEP;
      const hits = stepPuck(k, field, this.bricks, this.fire > 0);
      // Brett: Je weiter außen die Kugel aufkommt, desto schräger fliegt sie weg
      if (k.vy > 0 && k.y + R >= this.padY && k.y + R <= this.padY + 34 && Math.abs(k.x - pad.x) <= pad.w / 2 + R * 0.6) {
        const off = Math.max(-1, Math.min(1, (k.x - pad.x) / (pad.w / 2)));
        const a = -Math.PI / 2 + off * 1.05;
        k.vx = Math.cos(a); k.vy = Math.sin(a);
        k.y = this.padY - R;
        env.sound.tick?.();
        fx.ring(k.x, this.padY, '#ffffff', 70);
      }
      if (hits.length) {
        for (const h of hits) this.strike(h);
        this.bricks = this.bricks.filter((q) => q.hp > 0);
      }
      // unten heraus
      if (k.y - R > field.h + 20) { this.carry = 0; this.lose('Daneben!'); this.serve(); return; }
    }
  }

  /**
   * Wo die Kugel unten ankommt: Weg mit Abprallern an Wänden und Klötzen bis zur Höhe des Bretts.
   * Liefert die Eckpunkte des Wegs (der letzte ist der Landepunkt) oder null.
   */
  path() {
    const { field } = this.env;
    const k = { ...this.puck };
    const fire = this.fire > 0;
    const gone = new Set(); // Klötze, die bei diesem Treffer zerbrechen würden
    const pts = [{ x: k.x, y: k.y }];
    // Die Klötze sinken, während die Kugel fliegt: je Schritt um so viel, wie das Spiel sie in der Zeit absenkt
    const ramp = this.p.steady ? 1 : this.env.ramp;
    const speed = this.p.speed * ramp * this.warm * (fire ? 1.15 : 1);
    const sinkStep = (this.p.sink * ramp * this.warm * STEP) / speed;
    let sunk = 0;
    for (let i = 0; i < 5000; i++) {
      const vx = k.vx, vy = k.vy;
      sunk += sinkStep;
      const hits = stepPuck(k, field, this.bricks, fire, gone, sunk);
      for (const h of hits) if (h.hp <= (fire ? 2 : 1)) gone.add(h);
      if (k.vx !== vx || k.vy !== vy) pts.push({ x: k.x, y: k.y });
      if (k.vy > 0 && k.y + R >= this.padY) { pts.push({ x: k.x, y: this.padY - R }); return pts; }
    }
    return null;
  }

  /** Leicht: gestrichelte Linie von der Kugel bis dorthin, wo sie landet, und eine Markierung am Brett. */
  drawAim(ctx) {
    // Liegt die Kugel noch auf dem Brett, wandert sie mit – dann keine Linie (sie würde nur zappeln)
    if (this.wait > 0) return;
    const k = this.puck;
    // Den Weg nur neu berechnen, wenn die Kugel die Richtung ändert oder Klötze verschwinden;
    // dazwischen bleibt er gleich und wird nur vorn gekürzt. So steht die Linie ruhig.
    // Zusätzlich alle 0,2 s neu, damit die Vorhersage dem Spiel nicht davonläuft.
    const key = `${Math.sign(k.vx)}${Math.sign(k.vy)}${k.vx.toFixed(3)}|${this.bricks.length}|${this.fire > 0}`;
    if (key !== this.aimKey || this.time - (this.aimAt ?? 0) > 0.2) { this.aimKey = key; this.aimAt = this.time; this.aimPath = this.path(); }
    const full = this.aimPath;
    if (!full) return;
    // Punkte, an denen die Kugel schon vorbei ist, weglassen
    let i = 1;
    while (i < full.length - 1 && (full[i].x - k.x) * k.vx + (full[i].y - k.y) * k.vy < 0) i++;
    const pts = [{ x: k.x, y: k.y }, ...full.slice(i)];
    const end = pts[pts.length - 1];
    // Landepunkt weich nachführen
    this.aimX = this.aimX == null ? end.x : this.aimX + (end.x - this.aimX) * 0.25;
    end.x = this.aimX;
    ctx.save();
    ctx.setLineDash([14, 12]);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    // Landepunkt: Ring über dem Brett und ein Pfeil nach unten
    const pulse = 1 + 0.06 * Math.sin(this.time * 4);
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

  /** Ein Klotz als Kerlchen. */
  drawBrick(ctx, b, fire) {
    const pop = 1 + 0.08 * b.hit;
    const w = b.w * pop, h = b.h * pop, x = b.x - (w - b.w) / 2, y = b.y - (h - b.h) / 2;
    const gold = b.kind === 'gold', hard = b.kind === 'hard';
    const base = gold ? '#ffffff' : tone(b.color, hard ? 40 : 54);
    ctx.save();
    // gezeichneter Klotz (eingefärbt), Gesicht und Pflaster kommen darüber
    const sprite = drawSprite(ctx, gold ? 'brick-star' : hard && b.hp > 1 ? 'brick-hard' : 'brick', x + w / 2, y + h / 2, 0,
      { w: w / 0.76, h: h / 0.36, tint: gold ? undefined : tone(b.color, hard ? 58 : 66) });
    if (!sprite) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, gold ? '#ffffff' : tone(b.color, hard ? 52 : 66));
    g.addColorStop(1, base);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = gold ? fire : tone(b.color, 26);
    ctx.stroke();
    // Glanz oben
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 6, w * 0.45, 7, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    }
    const cx = x + w / 2, cy = y + h / 2 + 3;
    if (gold) {
      if (!sprite) star(ctx, cx, cy, 17, fire, this.time * 2);
    } else {
      // Gesicht: Augen folgen der Kugel, beim Treffer zugekniffen
      const k = this.puck;
      const d = Math.hypot(k.x - cx, k.y - cy) || 1;
      const px = ((k.x - cx) / d) * 2.2, py = ((k.y - cy) / d) * 2.2;
      const ink = tone(b.color, 16);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineCap = 'round';
      for (const sx of [-1, 1]) {
        const ex = cx + sx * 15, ey = cy - 5;
        if (b.hit > 0.3) {
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(ex - 5, ey - 4); ctx.lineTo(ex + 1 * sx, ey); ctx.lineTo(ex - 5, ey + 4);
          ctx.moveTo(ex + 5, ey - 4); ctx.lineTo(ex - 1 * sx, ey); ctx.lineTo(ex + 5, ey + 4); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.ellipse(ex, ey, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(ex + px, ey + py + 1, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + px - 1.5, ey + py - 1, 1.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (b.hit > 0.3) ctx.ellipse(cx, cy + 10, 4, 5, 0, 0, Math.PI * 2);
      else ctx.arc(cx, cy + 6, 6, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      // Bäckchen
      ctx.fillStyle = 'rgba(255,150,180,0.45)';
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sx * 27, cy + 6, 5, 3, 0, 0, Math.PI * 2); ctx.fill(); }
      if (hard && b.hp > 1) {
        // Nieten in den Ecken: dieser hält zwei Treffer aus
        ctx.fillStyle = tone(b.color, 80);
        for (const [ox, oy] of [[10, 12], [w - 10, 12], [10, h - 10], [w - 10, h - 10]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, 3.5, 0, Math.PI * 2); ctx.fill(); }
      } else if (hard) {
        // Pflaster nach dem ersten Treffer
        ctx.translate(x + w - 26, y + 14);
        ctx.rotate(-0.5);
        ctx.fillStyle = '#ffe3c4';
        ctx.fillRect(-14, -5, 28, 10);
        ctx.fillStyle = '#e8b98d';
        ctx.fillRect(-4, -5, 8, 10);
      }
    }
    ctx.restore();
  }

  /** Das Brett: abgerundet, Blau-Weiss gestreift, mit dunkler Kontur. */
  drawPad(ctx, pad) {
    if (drawSprite(ctx, 'paddle', pad.x, this.padY + 13, 0, { w: pad.w / 0.79, h: 30 / 0.2 })) return;
    const x = pad.x - pad.w / 2, y = this.padY, w = pad.w, h = 26;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 13);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#2a63d4';
    for (let sx = x - h; sx < x + w + h; sx += 36) {
      ctx.beginPath(); ctx.moveTo(sx, y + h); ctx.lineTo(sx + 14, y + h); ctx.lineTo(sx + 14 + h, y); ctx.lineTo(sx + h, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 13);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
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
    // Klötze: kleine Kerlchen mit Glanz und Gesicht, die zur Kugel schauen und beim Treffer
    // die Augen zukneifen. Harte tragen Nieten (nach dem ersten Treffer ein Pflaster), goldene einen Stern.
    for (const b of this.bricks) this.drawBrick(ctx, b, fire);
    // Brett: abgerundet, mit Blau-Weiss-Streifen
    this.drawPad(ctx, pad);
    if (this.p.aim) this.drawAim(ctx);
    // Kugel, als Feuerkugel mit Schweif (gezeichnete Figur, wenn geladen)
    const k = this.puck;
    if (!drawSprite(ctx, this.fire > 0 ? 'fireball' : 'ball', k.x, k.y, (R * 2) / (this.fire > 0 ? 0.34 : 0.53), { rot: this.fire > 0 ? Math.atan2(k.vy, k.vx) + Math.PI / 4 : 0 })) {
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
      // fröhliches Gesicht, schaut in Flugrichtung
      const fx = k.x + k.vx * R * 0.15, fy = k.y + k.vy * R * 0.15;
      ctx.fillStyle = INK;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + sx * R * 0.32, fy - R * 0.15, R * 0.11, R * 0.15, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.lineWidth = R * 0.12; ctx.strokeStyle = INK; ctx.lineCap = 'round';
      ctx.arc(fx, fy + R * 0.05, R * 0.3, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    }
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
  scale: [4, 0.55, 0.6],
  medals: [[260, 420, 590], [240, 540, 960], [340, 710, 1070]],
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

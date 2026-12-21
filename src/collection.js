// Die Schatzkammer: die Schatzsuche des Tages als endloser Weg mit Kisten, die drei Aufgaben bis zur nächsten Kiste,
// die neuesten Funde – und von hier aus die Alben aller Serien (AlbumScene) mit jedem einzelnen
// Sammelstück (SeriesScene). Ausrüstung (Ballschweif, Mütze) lässt sich im Album an- und ablegen.
import { DwellButton, icons, text, title, caption, star } from './ui.js';
import { ButtonScene } from './scenebase.js';
import { pauseLight } from './colorguard.js';
import { todaysMissions, nextChest, openTasks, legProgress, chestAt } from './quests.js';
import { TREASURES, TREASURE_BY_ID, SETS, RARITY, setItems } from './schaetze.js';
import { treasureArt, drawChest, preloadTreasures } from './treasureart.js';
import { coachFigure } from './coachfigure.js';

const INK = 'hsl(224 70% 10%)';
const RARITY_COLOR = [null, '#ffffff', '#c4cedd', '#b9a3ff', '#ffe7a6'];

/** Wie viele Stücke einer Serie der Spieler hat. */
const owned = (p, list) => list.filter((t) => p.items?.[t.id]).length;

/** Die zuletzt gefundenen Stücke (neueste zuerst). */
function newest(p, n) {
  const ids = Object.keys(p.items ?? {}).filter((id) => TREASURE_BY_ID[id]);
  // Gleicher Tag: Reihenfolge des Eintragens (spätere zuerst)
  return ids.map((id, k) => ({ id, d: String(p.items[id]), k })).sort((a, b) => b.d.localeCompare(a.d) || b.k - a.k).slice(0, n).map((e) => TREASURE_BY_ID[e.id]);
}

/** Ein Sammelstück zeichnen (Bild oder Ersatz) mit Mittelpunkt x, y und Kantenlänge size. */
function drawTreasure(ctx, item, x, y, size, has) {
  const img = treasureArt(item.id, has);
  pauseLight(() => {
    if (img) ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    else {
      ctx.beginPath();
      ctx.arc(x, y, size * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = has ? 'hsl(222 85% 40%)' : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
  });
}

/** Häkchen in einem weißen Kreis. */
function check(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y);
  ctx.lineTo(x - r * 0.1, y + r * 0.35);
  ctx.lineTo(x + r * 0.5, y - r * 0.35);
  ctx.lineWidth = r * 0.24;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Los-Symbol: ein Dreieck (weiß, wie alle Symbole). */
function playIcon(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(-r * 0.22, -r * 0.34);
  ctx.lineTo(r * 0.36, 0);
  ctx.lineTo(-r * 0.22, r * 0.34);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();
}

/** Symbol für die Alben: drei aufgefächerte Karten mit Stern (weiß, wie alle Symbole). */
function albumIcon(ctx, r) {
  ctx.lineWidth = r * 0.07;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff';
  for (const a of [-0.38, 0, 0.38]) {
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.roundRect(-r * 0.24, -r * 0.52, r * 0.48, r * 0.7, r * 0.08);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  star(ctx, 0, -r * 0.17, r * 0.15, '#fff', 0);
}

// ---------------------------------------------------------------------------

/** Wo der Spieler zwischen der letzten (-1) und der nächsten Kiste (0) steht. */
const walkerAt = (prog) => -0.7 + 0.55 * prog;

export class CollectionScene extends ButtonScene {
  hideNote = true; // unten steht eine eigene Infozeile
  plain = true;

  /** Wo auf dem endlosen Weg ein Punkt liegt: s = Abstand in Kisten von der nächsten Kiste (0 = die nächste Kiste). */
  trailAt(s) {
    const { w } = this.field;
    const gap = Math.max(380, w * 0.3); // so weit liegen zwei Kisten auseinander
    const x = w * 0.66 + s * gap;
    // Wellenform: hängt am Weg (s), nicht am Bildschirm, damit die Kisten mitwandern
    const y = 300 + Math.sin(s * 2.3 + 0.6) * 46 + Math.sin(s * 5.1) * 12;
    return { x, y };
  }

  layout() {
    const { app } = this;
    const { w } = this.field;
    // Neueste Funde: Stellen, auf die man den Ball legt, um den Namen zu hören
    const finds = newest(app.profile, w >= 1300 ? 6 : 5);
    const step = Math.min(190, (w - 420) / Math.max(1, finds.length));
    this.spots = finds.map((item, i) => ({ item, x: w / 2 + (i - (finds.length - 1) / 2) * step, y: 800 }));
    this.chosen = null;
    preloadTreasures(finds.map((t) => t.id));
    this.buttons = [
      new DwellButton({ x: 70, y: 930, r: 48, icon: icons.back, onActivate: this.act(() => app.menu()) }),
      new DwellButton({ x: w - 92, y: 872, r: 58, color: app.palette()[0], icon: albumIcon, label: 'Alben', onActivate: this.act(() => app.show(new AlbumScene(app))) }),
    ];
    // Ball auf den Spieler-Punkt am Weg: los geht's – direkt zur passenden Übung oder zum Schwerpunkt
    const quest = todaysMissions(app.profile, app.categories, app.today());
    const open = openTasks(quest);
    const m = open.find((t) => t.type === 'game') ?? open.find((t) => t.type === 'cat');
    const q = this.trailAt(walkerAt(legProgress(quest)));
    this.walker = q;
    this.buttons.push(new DwellButton({
      x: q.x, y: q.y, r: 34, color: '#fff', icon: playIcon, label: 'Spielen',
      onActivate: this.act(() => {
        const cat = m?.type === 'cat' ? app.categories.find((c) => c.id === m.cat) : null;
        const game = m?.type === 'game' ? app.categories.flatMap((c) => c.games).find((g) => g.id === m.game) : null;
        if (game) app.levels(game);
        else if (cat) app.category(cat);
        else app.menu();
      }),
    }));
  }

  update(dt, ball) {
    super.update(dt, ball);
    if (!ball.visible) return;
    const hit = this.spots.find((s) => Math.hypot(ball.x - s.x, ball.y - s.y) < 70);
    if (hit && hit !== this.chosen) {
      this.chosen = hit;
      this.app.sound.blip();
      this.app.voice.say(`${hit.item.name}.`);
    }
  }

  onClick(x, y) {
    super.onClick(x, y);
    const hit = this.spots.find((s) => Math.hypot(x - s.x, y - s.y) < 70);
    if (hit) this.chosen = hit;
  }

  draw(ctx) {
    const { app } = this;
    const { w } = this.field;
    const p = app.profile;
    const quest = todaysMissions(p, app.categories, app.today());
    const have = owned(p, TREASURES);
    const complete = SETS.filter((s) => { const l = setItems(s.id); return owned(p, l) === l.length; }).length;
    title(ctx, 'Schatzkammer', w / 2, 66, 64, '#ffffff');
    text(ctx, `${have} von ${TREASURES.length} Schätzen gesammelt${complete ? ` · ${complete} ${complete === 1 ? 'Serie' : 'Serien'} komplett` : ''}`, w / 2, 120, 26, '#dbe6ff', 'center', 0, 500);

    // ---- der endlose Weg: hinten die geöffneten Kisten, vorn die nächsten ----
    caption(ctx, quest.leg ? `HEUTE GEÖFFNET: ${quest.leg} ${quest.leg === 1 ? 'KISTE' : 'KISTEN'}` : 'DEINE SCHATZSUCHE HEUTE', w / 2, 150, 22, '#fff', 'center');
    const prog = legProgress(quest), here = walkerAt(prog);
    const fade = (x) => Math.max(0, Math.min(1, Math.min(x, w - x) / 160)); // zum Rand hin verblassen
    // der Weg selbst, als Linie aus vielen kurzen Stücken (er läuft links und rechts aus dem Bild)
    const from = -3, to = 2.2, steps = 260;
    ctx.lineCap = 'round';
    for (let i = 0; i < steps; i++) {
      const s0 = from + ((to - from) * i) / steps, s1 = from + ((to - from) * (i + 1)) / steps;
      const a = this.trailAt(s0), b = this.trailAt(s1);
      const k = fade((a.x + b.x) / 2);
      if (k <= 0) continue;
      const walked = s1 <= here;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineWidth = 16;
      ctx.strokeStyle = walked ? `rgba(255,255,255,${k})` : `rgba(255,255,255,${0.18 * k})`;
      ctx.stroke();
    }
    // Trittsteine zwischen den Kisten (ohne Nummern: es ist eine Suche, kein Abzählen)
    for (let s = Math.ceil(from * 4) / 4; s <= to; s += 0.25) {
      if (Math.abs(s - Math.round(s)) < 0.01) continue;
      const q = this.trailAt(s);
      const k = fade(q.x);
      if (k <= 0) continue;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = s <= here ? `rgba(219,230,255,${k})` : `rgba(255,255,255,${0.35 * k})`;
      ctx.fill();
    }
    // Kisten: die schon geöffneten (hinten) und die nächsten (vorn)
    for (let j = -3; j <= 2; j++) {
      const leg = quest.leg + j;
      if (leg < 0) continue;
      const box = chestAt(leg);
      const q = this.trailAt(j);
      const k = fade(q.x);
      if (k <= 0) continue;
      const open = j < 0, next = j === 0;
      ctx.save();
      ctx.globalAlpha = k * (j > 0 ? 0.75 : 1);
      ctx.translate(q.x, q.y - 8 + (next ? -Math.abs(Math.sin(this.time * 5)) * 8 : 0));
      const sc = Math.min(1, Math.max(0, (this.time - (j + 3) * 0.06) / 0.3));
      ctx.scale(sc, sc);
      if (next && prog > 0.6) ctx.rotate(Math.sin(this.time * 16) * 0.08);
      const size = (box.tier === 4 ? 50 : 42) * (next ? 1.15 : 1);
      pauseLight(() => drawChest(ctx, box.tier, size, open ? 1 : 0, open ? 0.5 : 0, this.time));
      ctx.restore();
      ctx.globalAlpha = k;
      text(ctx, box.name, q.x, q.y + 74, next ? 26 : 22, next ? '#ffffff' : '#dbe6ff', 'center', 0, 600);
      if (open) for (let s = 0; s < 3; s++) star(ctx, q.x + Math.cos(this.time * 2 + s * 2.1) * 52, q.y - 50 + Math.sin(this.time * 2 + s * 2.1) * 18, 7, '#ffffff', this.time);
      ctx.globalAlpha = 1;
    }
    // der Ball des Spielers hüpft über dem Spielen-Knopf
    const me = this.walker;
    const hop = Math.abs(Math.sin(this.time * 4)) * 12;
    ctx.beginPath();
    ctx.arc(me.x, me.y - 48 - hop, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // ---- die drei Aufgaben bis zur nächsten Kiste ----
    const cx0 = 150, cx1 = w - 150, cy0 = 440, ch = 210;
    ctx.beginPath();
    ctx.roundRect(cx0, cy0, cx1 - cx0, ch, 24);
    ctx.fillStyle = 'rgba(36,87,224,0.32)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    const box = nextChest(quest);
    const left = openTasks(quest).length;
    caption(ctx, 'DREI AUFGABEN BIS ZUR NÄCHSTEN KISTE', cx0 + 34, cy0 + 34, 22, '#fff', 'left');
    const right = 290;
    quest.list.forEach((m, i) => {
      const y = cy0 + 82 + i * 50;
      const ok = m.n >= m.target;
      // Kreis: abgehakt oder leer
      ctx.beginPath();
      ctx.arc(cx0 + 52, y, 17, 0, Math.PI * 2);
      ctx.fillStyle = ok ? '#ffffff' : 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      if (ok) check(ctx, cx0 + 52, y, 17);
      const tx = cx0 + 84;
      text(ctx, m.text, tx, y + 1, m.text.length > 44 ? 25 : 29, ok ? '#dbe6ff' : '#ffffff', 'left', 0, ok ? 500 : 600);
      if (!ok && m.target > 1) {
        // kleiner Balken rechts daneben
        const bw = 150, bx = cx1 - right - bw - 30;
        ctx.beginPath(); ctx.roundRect(bx, y - 7, bw, 14, 7); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
        const k = Math.min(1, m.n / m.target);
        if (k > 0) { ctx.beginPath(); ctx.roundRect(bx, y - 7, Math.max(14, bw * k), 14, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); }
        text(ctx, `${m.n.toLocaleString('de-DE')} von ${m.target.toLocaleString('de-DE')}`, bx + bw + 12, y + 1, 20, '#ffffff', 'left', 0, 500);
      }
    });
    // rechts: die nächste Kiste und wie viel noch fehlt
    ctx.save();
    ctx.translate(cx1 - 90, cy0 + 96 + Math.sin(this.time * 3) * 3);
    ctx.rotate(Math.sin(this.time * (left <= 1 ? 18 : 6)) * (left <= 1 ? 0.1 : 0.04));
    pauseLight(() => drawChest(ctx, box.tier, 44, 0, 0, this.time));
    ctx.restore();
    text(ctx, left === 1 ? 'Nur noch 1 Aufgabe' : `Noch ${left} Aufgaben`, cx1 - 90, cy0 + 170, 24, '#ffffff', 'center', 0, 600);

    // ---- neueste Funde ----
    caption(ctx, 'DEINE NEUESTEN SCHÄTZE', w / 2, 700, 22, '#fff', 'center');
    if (!this.spots.length) {
      text(ctx, 'Noch leer – schaffe die drei Aufgaben, dann geht deine erste Kiste auf!', w / 2, 790, 30, '#dbe6ff', 'center', 0, 500);
    }
    this.spots.forEach((s, i) => {
      const pick = this.chosen === s;
      const size = (pick ? 150 : 132) * Math.min(1, Math.max(0, (this.time - 0.3 - i * 0.06) / 0.3));
      if (size <= 0) return;
      drawTreasure(ctx, s.item, s.x, s.y + Math.sin(this.time * 2 + i) * 4, size, true);
      if (pick) text(ctx, s.item.name, s.x, s.y + 88, 24, RARITY_COLOR[s.item.rarity], 'center', 0, 600);
    });
    if (this.spots.length) {
      ctx.globalAlpha = this.pulse();
      caption(ctx, 'Ball auf einen Schatz: Robin sagt, was es ist', w / 2, 940, 22, '#fff', 'center');
      ctx.globalAlpha = 1;
    }
    super.draw(ctx);
    if (quest.chest && !this.cheered) { coachFigure.react('jubel', 3); this.cheered = true; }
  }
}

// ---------------------------------------------------------------------------

/** Übersicht der Alben: je Serie ein Aufnäher mit dem schönsten eigenen Stück. */
export class AlbumScene extends ButtonScene {
  hideNote = true;
  plain = true;

  layout() {
    const { app } = this;
    const { w } = this.field;
    const p = app.profile;
    const cols = w >= 1400 ? 7 : 5;
    const rows = Math.ceil(SETS.length / cols);
    const cell = Math.min(210, (w - 200) / cols);
    const r = Math.min(66, cell * 0.36);
    this.buttons = SETS.map((set, i) => {
      const list = setItems(set.id);
      const got = list.filter((t) => p.items?.[t.id]);
      // Bild: das seltenste eigene Stück, sonst der Schattenriss des legendären
      const best = [...got].sort((a, b) => b.rarity - a.rarity)[0];
      const shown = best ?? [...list].sort((a, b) => b.rarity - a.rarity)[0];
      preloadTreasures([shown.id]);
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? SETS.length - row * cols : cols;
      const col = i - row * cols;
      const done = got.length === list.length;
      return new DwellButton({
        x: w / 2 + (col - (inRow - 1) / 2) * cell, y: (rows > 2 ? 250 : 300) + row * (rows > 2 ? 225 : 290), r,
        color: done ? '#fff' : 'hsl(222 85% 40%)',
        icon: (ctx, rr) => {
          const img = treasureArt(shown.id, !!best);
          if (img) pauseLight(() => ctx.drawImage(img, -rr * 1.15, -rr * 1.15, rr * 2.3, rr * 2.3));
        },
        label: set.name,
        sub: done ? 'komplett ★' : `${got.length} von ${list.length}`,
        onActivate: this.act(() => app.show(new SeriesScene(app, set.id))),
      });
    });
    this.buttons.push(new DwellButton({ x: 70, y: 930, r: 48, icon: icons.back, onActivate: this.act(() => app.collection()) }));
  }

  draw(ctx) {
    const { w } = this.field;
    const p = this.app.profile;
    title(ctx, 'Deine Alben', w / 2, 74, 64, '#ffffff');
    text(ctx, `${owned(p, TREASURES)} von ${TREASURES.length} Schätzen · Ball auf ein Album, um es aufzuschlagen`, w / 2, 130, 26, '#dbe6ff', 'center', 0, 500);
    super.draw(ctx);
  }
}

// ---------------------------------------------------------------------------

/** Ein Album: alle Stücke einer Serie, gefundene farbig, fehlende als Schattenriss. */
export class SeriesScene extends ButtonScene {
  hideNote = true;
  plain = true;

  constructor(app, set) {
    super(app);
    this.set = set;
    this.items = setItems(set);
    preloadTreasures(this.items.map((t) => t.id));
  }

  layout() {
    const { app } = this;
    const { w } = this.field;
    const cols = 5, rows = Math.ceil(this.items.length / cols);
    const cell = Math.min(190, (w - 280) / cols);
    this.size = Math.min(138, cell * 0.92);
    const top = rows > 2 ? 226 : 330;
    this.spots = this.items.map((item, i) => ({ item, x: w / 2 + ((i % cols) - (cols - 1) / 2) * cell, y: top + Math.floor(i / cols) * 152 }));
    const go = (d) => this.act(() => {
      const k = SETS.findIndex((s) => s.id === this.set);
      app.show(new SeriesScene(app, SETS[(k + d + SETS.length) % SETS.length].id));
    });
    this.buttons = [
      new DwellButton({ x: 70, y: 930, r: 48, icon: icons.back, onActivate: this.act(() => app.show(new AlbumScene(app))) }),
      new DwellButton({ x: 70, y: 470, r: 44, icon: icons.back, onActivate: go(-1) }),
      new DwellButton({ x: w - 70, y: 470, r: 44, icon: (ctx, r) => { ctx.scale(-1, 1); icons.back(ctx, r); }, onActivate: go(1) }),
    ];
    // Ausrüstung: ein gefundenes Stück lässt sich an- und ablegen
    const it = this.chosen()?.item;
    const p = app.profile;
    if (it?.kind && p.items?.[it.id]) {
      const on = p.gear?.[it.kind] === it.id;
      this.buttons.push(new DwellButton({
        x: w - 92, y: 880, r: 50, color: on ? '#fff' : 'hsl(222 85% 40%)', icon: icons.medal, label: on ? 'Ablegen' : 'Anlegen',
        onActivate: this.act(() => {
          p.gear ??= { trail: null, hat: null };
          p.gear[it.kind] = on ? null : it.id;
          app.save();
          app.applyGear();
          this.layout();
        }),
      }));
    }
  }

  /** Das gewählte Stück (über seine ID, damit es ein neues layout() übersteht). */
  chosen() { return this.spots?.find((s) => s.item.id === this.chosenId) ?? null; }

  pick(hit) {
    if (!hit || hit.item.id === this.chosenId) return;
    this.chosenId = hit.item.id;
    const has = !!this.app.profile.items?.[hit.item.id];
    this.app.sound.blip();
    this.app.voice.say(has ? `${hit.item.name}. ${RARITY[hit.item.rarity].name}.` : 'Den hast du noch nicht. Vielleicht in der nächsten Kiste!');
    this.layout();
  }

  update(dt, ball) {
    super.update(dt, ball);
    if (!ball.visible) return;
    this.pick(this.spots.find((s) => Math.hypot(ball.x - s.x, ball.y - s.y) < this.size * 0.42));
  }

  onClick(x, y) {
    super.onClick(x, y);
    this.pick(this.spots.find((s) => Math.hypot(x - s.x, y - s.y) < this.size * 0.42));
  }

  draw(ctx) {
    const { w } = this.field;
    const p = this.app.profile;
    const set = SETS.find((s) => s.id === this.set);
    const got = owned(p, this.items);
    title(ctx, set.name, w / 2, 70, 62, '#ffffff');
    const missingTop = this.items.filter((t) => !p.items?.[t.id]).sort((a, b) => b.rarity - a.rarity)[0];
    text(ctx, got === this.items.length ? `Alle ${got} gesammelt – Album komplett!` : `${got} von ${this.items.length} gesammelt${missingTop?.rarity === 4 ? ' · das legendäre Stück fehlt noch' : ''}`, w / 2, 124, 26, '#dbe6ff', 'center', 0, 500);
    this.spots.forEach((s, i) => {
      const has = !!p.items?.[s.item.id];
      const pick = this.chosenId === s.item.id;
      const appear = Math.min(1, Math.max(0, (this.time - i * 0.03) / 0.3));
      if (appear <= 0) return;
      const size = this.size * appear * (pick ? 1.14 : 1);
      const bob = has ? Math.sin(this.time * 2 + i * 0.7) * 3 : 0;
      drawTreasure(ctx, s.item, s.x, s.y + bob, size, has);
      if (!has) pauseLight(() => {
        // Fragezeichen im Kreis: in beiden Bodenfarben gut zu sehen
        const qx = s.x + this.size * 0.3, qy = s.y + this.size * 0.3, qr = this.size * 0.15;
        ctx.beginPath();
        ctx.arc(qx, qy, qr, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        text(ctx, '?', qx, qy + 2, qr * 1.4, INK, 'center', 0, 700);
      });
      if (has && p.gear?.[s.item.kind] === s.item.id) caption(ctx, 'ANGELEGT', s.x, s.y + this.size * 0.56, 22, '#fff', 'center');
      if (pick) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, this.size * 0.56, 0, Math.PI * 2);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
    });
    // Erklärung zum gewählten Stück
    const chosen = this.chosen();
    const x0 = 150, x1 = w - (chosen?.item.kind && p.items?.[chosen.item.id] ? 170 : 150);
    ctx.beginPath();
    ctx.roundRect(x0, 860, x1 - x0, 120, 22);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    const mid = (x0 + x1) / 2;
    if (!chosen) {
      ctx.globalAlpha = this.pulse();
      text(ctx, 'Lege den Ball auf einen Schatz:', mid, 902, 28, '#fff', 'center', 0, 500);
      text(ctx, 'Dann steht hier, was es ist.', mid, 942, 24, '#dbe6ff', 'center', 0, 500);
      ctx.globalAlpha = 1;
    } else {
      const it = chosen.item;
      const day = p.items?.[it.id];
      if (day) {
        text(ctx, it.name, mid, 900, 36, '#ffffff', 'center', 0, 600);
        text(ctx, `${RARITY[it.rarity].name} · gefunden am ${niceDay(day)}`, mid, 944, 24, RARITY_COLOR[it.rarity], 'center', 0, 500);
      } else {
        text(ctx, `Noch nicht gefunden · ${RARITY[it.rarity].name}`, mid, 900, 32, '#ffffff', 'center', 0, 600);
        text(ctx, it.rarity >= 3 ? 'Am ehesten in einer Gold- oder Diamant-Kiste!' : 'Vielleicht schon in der nächsten Kiste!', mid, 944, 24, '#dbe6ff', 'center', 0, 500);
      }
    }
    super.draw(ctx);
  }
}

/** Tag als kurzes Datum ("2026-12-03" -> "3.12.2026"). */
function niceDay(key) {
  const d = new Date(`${key}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return typeof document !== 'undefined' && document.documentElement.lang === 'en'
    ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

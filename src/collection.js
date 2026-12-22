// Die Schatzkammer: die Schatzsuche des Tages als endloser Weg mit Kisten, die drei Aufgaben bis zur nächsten Kiste,
// die neuesten Funde – und von hier aus die Alben aller Serien (AlbumScene) mit jedem einzelnen
// Sammelstück (SeriesScene). Ausrüstung (Ballschweif, Mütze) lässt sich im Album an- und ablegen.
import { DwellButton, icons, text, title, caption, star, bubble } from './ui.js';
import { ButtonScene, jersey } from './scenebase.js';
import { tr } from './i18n.js';
import { taskIcon } from './taskicons.js';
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

/** Zahlwort für die Ansage („Noch zwei Aufgaben …“). */
const WORDS = ['keine', 'eine', 'zwei', 'drei'];

/**
 * Wohin eine Aufgabe führt, wenn man den Ball auf sie legt: zur passenden Übung oder zum Schwerpunkt.
 * Punkte, Sterne, schnelle Treffer und Ballkontakte gehen zur Übung des Tages (dort zählen die Punkte doppelt).
 */
export function taskRoute(app, m, quest) {
  const games = app.categories.flatMap((c) => c.games);
  const cat = app.categories.find((c) => c.id === m.cat);
  const daily = () => app.levels(app.daily());
  switch (m.type) {
    case 'game': { const g = games.find((x) => x.id === m.game); return g ? () => app.levels(g) : daily; }
    case 'cat': case 'catstar': return cat ? () => app.category(cat) : daily;
    case 'fresh': {
      const left = games.filter((g) => !quest.played.includes(g.id));
      const g = left[Math.floor(Math.random() * left.length)];
      return g ? () => app.levels(g) : daily;
    }
    case 'level': {
      const last = app.profile.history?.[app.profile.history.length - 1];
      const g = games.find((x) => x.id === last?.g);
      return g ? () => app.levels(g) : daily;
    }
    default: return daily;
  }
}

export class CollectionScene extends ButtonScene {
  hideNote = true; // unten steht eine eigene Infozeile
  plain = true;

  /** Wo auf dem endlosen Weg ein Punkt liegt: s = Abstand in Kisten von der nächsten Kiste (0 = die nächste Kiste). */
  trailAt(s) {
    const { w } = this.field;
    const gap = Math.max(380, w * 0.3); // so weit liegen zwei Kisten auseinander
    const x = w * 0.62 + s * gap;
    // Wellenform: hängt am Weg (s), nicht am Bildschirm, damit die Kisten mitwandern
    const y = 236 + Math.sin(s * 2.3 + 0.6) * 34 + Math.sin(s * 5.1) * 8;
    return { x, y };
  }

  layout() {
    const { app } = this;
    const { w } = this.field;
    const quest = todaysMissions(app.profile, app.categories, app.today());
    this.quest = quest;
    this.leg = quest.leg;
    this.buttons = [
      // Zurück oben links (unten links steht Robin)
      new DwellButton({ x: 70, y: 70, r: 46, icon: icons.back, onActivate: this.act(() => app.menu()) }),
      new DwellButton({ x: w - 92, y: 872, r: 58, color: app.palette()[0], icon: albumIcon, label: 'Alben', onActivate: this.act(() => app.show(new AlbumScene(app))) }),
    ];
    // Die drei Aufgaben als Aufnäher: Bild darauf, Ball darauf = Robin liest sie vor, liegen lassen = los
    const gap = Math.min(440, (w - 160) / 3);
    this.tasks = quest.list.map((m, i) => {
      const t = { m, x: w / 2 + (i - 1) * gap, y: 500, r: 60, width: gap - 40 };
      if (m.n < m.target) {
        t.button = new DwellButton({ x: t.x, y: t.y, r: t.r, dwell: 1.6, color: app.palette()[0], icon: taskIcon(m, app.categories), onActivate: this.act(() => taskRoute(app, m, quest)()) });
        this.buttons.push(t.button);
      }
      return t;
    });
    // Neueste Funde: auch Aufnäher – Ball darauf, und Robin sagt, was es ist
    const n = Math.max(3, Math.min(6, Math.floor((w - 400) / 130)));
    const finds = newest(app.profile, n);
    const step = Math.min(150, (w - 420) / Math.max(1, finds.length));
    const x0 = Math.max(330, w / 2 - 40);
    preloadTreasures(finds.map((t) => t.id));
    this.chosen = null;
    this.spots = finds.map((item, i) => {
      const s = { item, x: x0 + (i - (finds.length - 1) / 2) * step, y: 840 };
      s.button = new DwellButton({
        x: s.x, y: s.y, r: 50, dwell: 0.8, color: app.palette()[0],
        icon: (ctx, r) => drawTreasure(ctx, item, 0, 0, s.button?.under ? r * 1.5 : r * 2, true),
        onActivate: () => {
          this.chosen = s;
          app.sound.blip();
          app.voice.say(`${item.name}. ${RARITY[item.rarity]?.name ?? ''}.`);
        },
      });
      this.buttons.push(s.button);
      return s;
    });
    this.spoke = false;
  }

  update(dt, ball) {
    super.update(dt, ball);
    // Neuer Tag oder eine Kiste ging auf, während die Schatzkammer offen ist: neu aufbauen
    const quest = todaysMissions(this.app.profile, this.app.categories, this.app.today());
    if (quest !== this.quest || quest.leg !== this.leg) { this.layout(); return; }
    // Ball auf eine Aufgabe: Robin liest sie vor (einmal je Besuch)
    for (const t of this.tasks) {
      const on = !!t.button?.under && ball.visible;
      if (on && !t.heard) {
        this.app.voice.say(`${t.m.text}.`);
        coachFigure.say(t.m.text, 'zeigt', 1.4);
        this.line = t.m.text;
      }
      t.heard = on;
    }
  }

  /** Was Robin beim Öffnen sagt: wie viele Aufgaben noch fehlen und welche. */
  intro() {
    const quest = this.quest, box = nextChest(quest);
    const open = openTasks(quest);
    const head = open.length === 1 ? `Nur noch eine Aufgabe bis zur ${box.dat}` : `${open.length === 3 ? 'Drei' : `Noch ${WORDS[open.length]}`} Aufgaben bis zur ${box.dat}`;
    return { head, said: `${head}: ${open.map((m) => m.text).join(', ')}.` };
  }

  draw(ctx) {
    const { app } = this;
    const { w } = this.field;
    const p = app.profile;
    const quest = this.quest;
    const have = owned(p, TREASURES);
    const complete = SETS.filter((s) => { const l = setItems(s.id); return owned(p, l) === l.length; }).length;
    title(ctx, 'Schatzkammer', w / 2, 62, 60, '#ffffff');
    const parts = [have === 1 ? '1 Schatz gesammelt' : `${have} Schätze gesammelt`];
    if (complete) parts.push(complete === 1 ? '1 Serie komplett' : `${complete} Serien komplett`);
    if (quest.leg) parts.push(quest.leg === 1 ? 'heute 1 Kiste geöffnet' : `heute ${quest.leg} Kisten geöffnet`);
    text(ctx, parts.join('  ·  '), w / 2, 112, 26, '#ffffff', 'center', 0, 500);

    // ---- der endlose Weg: hinten die geöffneten Kisten, vorn die nächsten; er läuft aus dem Bild ----
    const prog = legProgress(quest), here = walkerAt(prog);
    const trace = (a, b) => {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const q = this.trailAt(a + ((b - a) * i) / 120);
        if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y);
      }
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    trace(here, 3);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    trace(-4, here);
    ctx.lineWidth = 16;
    ctx.stroke();
    const left = openTasks(quest).length;
    for (let j = -3; j <= 2; j++) {
      const leg = quest.leg + j;
      if (leg < 0) continue;
      const box = chestAt(leg);
      const q = this.trailAt(j);
      if (q.x < -80 || q.x > w + 80) continue;
      const open = j < 0, next = j === 0;
      ctx.save();
      ctx.translate(q.x, q.y - 8);
      if (next && left === 1) ctx.rotate(Math.sin(this.time * 14) * 0.08); // nur noch eine Aufgabe: die Kiste wackelt
      const size = (box.tier === 4 ? 48 : 42) * (next ? 1.2 : 1);
      pauseLight(() => drawChest(ctx, box.tier, size, open ? 1 : 0, 0, this.time));
      ctx.restore();
      const ty = q.y + (next ? 70 : 62);
      // Namen am Rand nicht abschneiden
      ctx.font = `600 ${next ? 28 : 24}px Fredoka, system-ui, sans-serif`;
      const half = ctx.measureText(box.name).width / 2;
      const lx = Math.max(half + 16, Math.min(w - half - 16, q.x));
      text(ctx, box.name, lx, ty, next ? 28 : 24, '#ffffff', 'center', 0, 600);
      if (next) caption(ctx, left === 1 ? 'Noch 1 Aufgabe' : `Noch ${left} Aufgaben`, lx, ty + 32, 22, '#fff', 'center');
    }
    // Wo der Spieler steht: sein Trikot auf dem Weg
    const me = this.trailAt(here);
    ctx.save();
    ctx.translate(me.x, me.y - 34);
    jersey(p)(ctx, 30);
    ctx.restore();

    // ---- die drei Aufgaben ----
    for (const t of this.tasks) {
      const { m } = t;
      const ok = m.n >= m.target;
      if (ok) {
        // erledigt: kein Knopf mehr, nur ein weißer Ring mit Haken
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r - 4, 0, Math.PI * 2);
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(t.x - t.r * 0.36, t.y + 2);
        ctx.lineTo(t.x - t.r * 0.08, t.y + t.r * 0.3);
        ctx.lineTo(t.x + t.r * 0.4, t.y - t.r * 0.28);
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      const lines = wrap(ctx, m.text, t.width, 26);
      lines.forEach((l, i) => text(ctx, l, t.x, t.y + t.r + 40 + i * 30, 26, '#ffffff', 'center', 0, ok ? 500 : 600));
      const yy = t.y + t.r + 40 + lines.length * 30 + 4;
      if (ok) caption(ctx, m.joker ? 'Joker von Robin' : 'Geschafft', t.x, yy, 22, '#fff', 'center');
      else if (m.target > 1) {
        text(ctx, `${m.n.toLocaleString('de-DE')} von ${m.target.toLocaleString('de-DE')}`, t.x, yy, 24, '#ffffff', 'center', 0, 500);
        // Balken: weißer Rahmen, gefüllt so weit, wie man ist
        const bw = Math.min(200, t.width - 40), bx = t.x - bw / 2, by = yy + 24;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, 16, 8);
        ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        const k = Math.min(1, m.n / m.target);
        if (k > 0) { ctx.beginPath(); ctx.roundRect(bx, by, Math.max(16, bw * k), 16, 8); ctx.fillStyle = '#ffffff'; ctx.fill(); }
      }
    }

    // ---- neueste Funde ----
    if (!this.spots.length) {
      text(ctx, 'Noch leer – schaffe die drei Aufgaben, dann geht deine erste Kiste auf!', Math.max(w / 2, 560), 840, 28, '#ffffff', 'center', 0, 500);
    }
    if (this.chosen) {
      const it = this.chosen.item;
      text(ctx, it.name, this.chosen.x, 760, 28, '#ffffff', 'center', 0, 600);
      for (let k = 0; k < it.rarity; k++) star(ctx, this.chosen.x + (k - (it.rarity - 1) / 2) * 26, 732, 10, '#ffffff');
    }
    super.draw(ctx);

    // ---- Robin unten links: sagt beim Öffnen, was bis zur nächsten Kiste fehlt ----
    const { head, said } = this.intro();
    if (!this.spoke && this.time > 0.4) {
      this.spoke = true;
      if (app.practice?.()) {
        this.line = 'Im Übungsmodus zählen die Aufgaben nicht';
        coachFigure.say(this.line, 'neutral');
      } else {
        this.line = `${head}!`;
        coachFigure.say(this.line, quest.chest ? 'jubel' : 'zeigt', 2);
        app.voice.say(said);
      }
    }
    coachFigure.draw(ctx, 92, 1000, 400, { crop: 0.42 });
    if (this.line) bubble(ctx, this.line, 190, 936, 26);
  }
}

/** Bricht str in Zeilen, die höchstens width breit sind (bei Schriftgröße size). */
function wrap(ctx, str, width, size) {
  ctx.font = `600 ${size}px Fredoka, system-ui, sans-serif`;
  const words = tr(str).split(' ');
  const lines = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && ctx.measureText(next).width > width) { lines.push(cur); cur = word; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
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

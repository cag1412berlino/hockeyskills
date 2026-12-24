// Trainingsplan für Trainer und Eltern (hockeyakademie.com/training): vorher am Laptop festlegen, welche
// Übungen es gibt, in welcher Reihenfolge, wie lange eine Runde dauert, welche Kinder sich abwechseln und
// wie lange das ganze Training geht. Danach läuft alles von selbst: Ansage, wer dran ist, kurze Pause mit
// Countdown, Runde, nächste Runde – ohne dass jemand auf dem Boden etwas auswählen muss.
// Die Übungen selbst sind dieselben wie sonst. Namen der Kinder bleiben auf diesem Gerät (im Plan stehen
// nur die Kennungen der Spieler, und ein geteilter Plan-Link enthält gar keine Spieler).
import { DwellButton, icons, text, title, caption, star, tone } from './ui.js';
import { ButtonScene, jersey } from './scenebase.js';
import { coachFigure } from './coachfigure.js';

export const LEVELS = ['Leicht', 'Mittel', 'Schwer'];
export const ROUND_SECONDS = [30, 45, 60, 90, 120, 180, 300];
export const TOTAL_MINUTES = [0, 10, 15, 20, 30, 45, 60, 90]; // 0 = jede Übung einmal
export const PAUSES = [5, 10, 15, 20, 30];
const COUNTDOWN = 3.5; // Countdown am Anfang jeder Runde (siehe PlayScene)

/** Ein neuer Plan mit vernünftigen Werten. */
export function newPlan(games = [], name = 'Mein Training') {
  return {
    v: 1, id: Math.random().toString(36).slice(2, 9), name,
    ids: games.slice(0, 4).map((g) => g.id), // Übungen
    level: 1, levels: {},                     // Stufe für alle, einzelne Übungen abweichend
    seconds: 60,                              // Länge einer Runde
    reps: 1,                                  // Runden je Übung, bevor gewechselt wird
    order: 'reihe',                           // 'reihe' oder 'zufall'
    turn: 'uebung',                           // 'uebung': alle Kinder spielen dieselbe Übung, dann die nächste; 'kind': die Übung wechselt mit jedem Kind
    minutes: 20,                              // ganzes Training; 0 = jede Übung einmal
    pause: 10,                                // Pause zwischen zwei Runden
    players: [],                              // Spieler-Kennungen auf diesem Gerät; leer = der aktuelle Spieler
  };
}

/**
 * Fertige Vorlagen: ein Klick, dann nur noch die Kinder auswählen. Jede Vorlage wird als eigener Plan
 * angelegt und lässt sich danach beliebig ändern.
 */
export const TEMPLATES = [
  { id: 'aufwaermen', name: 'Aufwärmen 10 Minuten', desc: 'Leichte Übungen aus allen Bereichen zum Warmwerden.',
    ids: ['line', 'targets', 'pendulum', 'stop', 'slalom'], level: 1, seconds: 45, reps: 1, order: 'reihe', turn: 'kind', minutes: 10, pause: 5 },
  { id: 'zirkel', name: 'Zirkel U10', desc: 'Eine Übung je Schwerpunkt, alle Kinder nacheinander – wie Stationen im Training.',
    ids: ['targets', 'slalom', 'pendulum', 'stop', 'tricks'], level: 2, seconds: 60, reps: 1, order: 'reihe', turn: 'uebung', minutes: 30, pause: 10 },
  { id: 'kleine', name: 'Kleine Kinder (U8)', desc: 'Leicht, kurze Runden, viel Abwechslung.',
    ids: ['targets', 'cloud', 'line', 'malen', 'spot'], level: 1, seconds: 30, reps: 1, order: 'zufall', turn: 'kind', minutes: 15, pause: 10 },
  { id: 'fuehren', name: 'Ballführung', desc: 'Nur Führen: Linie, Slalom, Draht, Achter und mehr.',
    ids: ['line', 'slalom', 'wire', 'eight', 'run', 'trace'], level: 2, seconds: 60, reps: 1, order: 'reihe', turn: 'uebung', minutes: 20, pause: 10 },
  { id: 'wechsel', name: 'Schnelle Hände', desc: 'Vorhand-Rückhand-Wechsel und Rhythmus.',
    ids: ['pendulum', 'taps', 'rhythm', 'doppel', 'rain'], level: 2, seconds: 45, reps: 2, order: 'reihe', turn: 'uebung', minutes: 20, pause: 10 },
  { id: 'stoppen', name: 'Stoppen und Zielen', desc: 'Ball anhalten, genau rollen, Ziele treffen.',
    ids: ['stop', 'spot', 'roll', 'targets', 'bricks'], level: 2, seconds: 60, reps: 1, order: 'reihe', turn: 'uebung', minutes: 20, pause: 10 },
  { id: 'profi', name: 'Für Fortgeschrittene', desc: 'Schwere Stufe, längere Runden, gemischt.',
    ids: ['slalom', 'wire', 'rain', 'doppel', 'chase', 'tricks', 'roll'], level: 3, seconds: 90, reps: 1, order: 'zufall', turn: 'kind', minutes: 30, pause: 10 },
  { id: 'bande', name: 'Über Bande', desc: 'Für Hallen mit Bande: Pässe gegen die Bande und annehmen.',
    ids: ['bandtor', 'bandvr', 'bandstopp', 'bandwinkel', 'banddoppel'], level: 1, seconds: 60, reps: 1, order: 'reihe', turn: 'uebung', minutes: 20, pause: 10 },
  { id: 'paare', name: 'Zu zweit', desc: 'Zwei Kinder spielen zusammen – zählt für niemanden, macht aber Spaß.',
    ids: ['pairtor', 'pairrally', 'pairballons', 'pairkartoffel'], level: 1, seconds: 90, reps: 1, order: 'reihe', turn: 'kind', minutes: 15, pause: 15 },
];

/** Neuer Plan aus einer Vorlage (Kinder wählt man danach selbst). */
export function planFromTemplate(id, games) {
  const t = TEMPLATES.find((x) => x.id === id);
  if (!t) return null;
  const { desc, id: _, ...rest } = t; // eslint-disable-line no-unused-vars
  return cleanPlan({ ...rest, id: newPlan().id, players: [] }, games);
}

const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);

/** Plan prüfen (aus dem Speicher oder einem Link): unbekannte Übungen fallen weg, Werte in gültige Bereiche. */
export function cleanPlan(raw, games) {
  const base = newPlan(games);
  const p = raw && typeof raw === 'object' ? raw : {};
  const known = new Set(games.map((g) => g.id));
  const ids = Array.isArray(p.ids) ? [...new Set(p.ids.filter((id) => known.has(id)))] : base.ids;
  const levels = {};
  for (const [id, l] of Object.entries(p.levels ?? {})) if (known.has(id) && [1, 2, 3].includes(l)) levels[id] = l;
  return {
    v: 1,
    id: typeof p.id === 'string' && /^[\w-]{1,20}$/.test(p.id) ? p.id : base.id,
    name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : base.name,
    ids, levels,
    level: pick(p.level, [1, 2, 3], 1),
    seconds: pick(p.seconds, ROUND_SECONDS, 60),
    reps: pick(p.reps, [1, 2, 3], 1),
    order: pick(p.order, ['reihe', 'zufall'], 'reihe'),
    turn: pick(p.turn, ['uebung', 'kind'], 'uebung'),
    minutes: pick(p.minutes, TOTAL_MINUTES, 20),
    pause: pick(p.pause, PAUSES, 10),
    players: Array.isArray(p.players) ? p.players.filter((x) => typeof x === 'string').slice(0, 12) : [],
  };
}

// ---------- Plan als Link teilen (ohne Spieler) ----------
const b64 = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

/** Kurzer Text für den Link: alles außer den Spielern (die Namen bleiben auf dem Gerät). */
export function planToCode(plan) {
  const { name, ids, levels, level, seconds, reps, order, turn, minutes, pause } = plan;
  return b64(JSON.stringify({ name, ids, levels, level, seconds, reps, order, turn, minutes, pause }));
}

/** Plan aus einem Link; ungültig -> null. */
export function planFromCode(code, games) {
  try {
    const plan = cleanPlan({ ...JSON.parse(unb64(String(code))), players: [] }, games);
    plan.id = newPlan().id;
    return plan.ids.length ? plan : null;
  } catch { return null; }
}

/** Die Stufe einer Übung im Plan. */
export const levelOf = (plan, gameId) => plan.levels[gameId] ?? plan.level;

/** Ungefähre Länge einer Runde mit Pause und Countdown, in Sekunden. */
export const turnSeconds = (plan) => plan.seconds + plan.pause + COUNTDOWN + 1;

/** Wie viele Runden passen hinein (bei „jede Übung einmal“: genau eine Runde je Übung und Kind). */
export function turnCount(plan, children = Math.max(1, plan.players.length)) {
  if (!plan.ids.length) return 0;
  if (!plan.minutes) return plan.ids.length * plan.reps * children;
  return Math.max(1, Math.floor((plan.minutes * 60) / turnSeconds(plan)));
}

/** Kurzbeschreibung für die Einrichtung, z. B. „12 Runden · etwa 20 Minuten · jedes Kind 4 Runden“. */
export function planSummary(plan, children = Math.max(1, plan.players.length)) {
  const n = turnCount(plan, children);
  if (!n) return 'Noch keine Übung gewählt.';
  const min = Math.round((n * turnSeconds(plan)) / 60);
  const each = Math.floor(n / children);
  return [`${n} ${n === 1 ? 'Runde' : 'Runden'}`, `etwa ${min} ${min === 1 ? 'Minute' : 'Minuten'}`,
    children > 1 ? `jedes Kind ${each === 1 ? 'eine Runde' : `etwa ${each} Runden`}` : null].filter(Boolean).join(' · ');
}

/**
 * Wer spielt als Nächstes was. players: Liste der Profile (null = Gast). rnd für den Zufall.
 * next() liefert { game, level, who } oder null, wenn das Training vorbei ist.
 */
export class TrainingRun {
  constructor(plan, games, players, rnd = Math.random) {
    this.plan = plan;
    this.players = players.length ? players : [null];
    this.rnd = rnd;
    this.list = plan.ids.map((id) => games.find((g) => g.id === id)).filter(Boolean);
    this.order = [];
    this.k = 0;            // so viele Runden wurden schon vergeben
    this.total = turnCount(plan, this.players.length);
    this.results = [];     // { who, game, level, score, stars, seconds }
    this.played = 0;       // gespielte Sekunden (ohne Pausen)
    this.started = null;
  }
  /** Übung Nummer n in der (je Durchgang neu gemischten) Reihenfolge. */
  gameAt(n) {
    const len = this.list.length;
    while (this.order.length <= n) {
      const cycle = [...this.list];
      if (this.plan.order === 'zufall') {
        for (let i = cycle.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [cycle[i], cycle[j]] = [cycle[j], cycle[i]]; }
        // nicht zweimal dieselbe Übung direkt hintereinander (beim Übergang zwischen zwei Durchgängen)
        if (len > 1 && cycle[0] === this.order[this.order.length - 1]) cycle.push(cycle.shift());
      }
      this.order.push(...cycle);
    }
    return this.order[n];
  }
  peek() {
    if (!this.list.length || this.k >= this.total) return null;
    const n = this.players.length, k = this.k, reps = this.plan.reps;
    // 'uebung': jede Übung reps-mal für alle Kinder nacheinander; 'kind': jedes Mal das nächste Kind, die Übung wechselt alle reps Runden
    const who = k % n;
    const slot = this.plan.turn === 'uebung' ? Math.floor(k / (n * reps)) : Math.floor(k / reps);
    const game = this.gameAt(slot);
    return { game, level: levelOf(this.plan, game.id), who, player: this.players[who], i: k };
  }
  next() {
    const t = this.peek();
    if (t) this.k++;
    return t;
  }
  add(result) {
    this.results.push(result);
    this.played += result.seconds || 0;
  }
  /** Zusammenfassung je Kind: Runden, Punkte, Sterne, Minuten. */
  summary(name = (p) => p?.name ?? 'Gast') {
    return this.players.map((p, who) => {
      const mine = this.results.filter((r) => r.who === who);
      return {
        who, player: p, name: name(p),
        rounds: mine.length,
        score: mine.reduce((s, r) => s + Math.round(r.score), 0),
        stars: mine.reduce((s, r) => s + r.stars, 0),
        minutes: Math.round(mine.reduce((s, r) => s + (r.seconds || 0), 0) / 60),
        best: mine.reduce((b, r) => (!b || r.score > b.score ? r : b), null),
      };
    });
  }
}

// ---------- Szenen auf dem Boden ----------

const starsRow = (ctx, x, y, n, size, color) => { for (let k = 0; k < 3; k++) star(ctx, x + (k - 1) * size * 2.4, y, size, k < n ? color : 'rgba(255,255,255,0.25)'); };

/** Pause zwischen zwei Runden: wer dran ist, welche Übung, Countdown. Startet von selbst. */
export class TrainingBreakScene extends ButtonScene {
  constructor(app, run, turn, last = null) {
    super(app);
    Object.assign(this, { run, turn, last });
    this.left = run.plan.pause;
    const many = run.players.length > 1;
    const who = many && turn.player ? `${turn.player.name} ist dran. ` : '';
    app.voice.say(`${many ? 'Wechsel! ' : ''}${who}${turn.game.name}.`);
  }
  layout() {
    const { w, h } = this.field;
    this.buttons = [
      new DwellButton({ x: w / 2, y: 820, r: 80, dwell: 0.8, color: this.app.palette()[1], icon: icons.speed(1), label: 'Los', onActivate: this.act(() => this.app.trainingPlay()) }),
      // Pause: absichtlich etwas länger halten, damit niemand aus Versehen anhält
      new DwellButton({ x: w - 100, y: h - 120, r: 52, dwell: 2.2, icon: pauseIcon, label: 'Pause', onActivate: this.act(() => this.app.trainingPause()) }),
    ];
  }
  update(dt, ball) {
    super.update(dt, ball);
    if (this.app.engine.scene !== this) return;
    this.left -= dt;
    if (this.left <= 0) this.app.trainingPlay();
  }
  draw(ctx) {
    const { w } = this.field;
    const c = this.app.palette();
    const { run, turn, last } = this;
    caption(ctx, `Runde ${turn.i + 1} von ${run.total}`, w / 2, 60, 24, '#fff', 'center');
    // Fortschritt als Balken (bei vielen Runden lesbarer als Punkte)
    const bw = Math.min(600, w - 300), bx = (w - bw) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(bx, 84, bw, 8);
    ctx.fillStyle = '#fff'; ctx.fillRect(bx, 84, bw * (turn.i / Math.max(1, run.total)), 8);
    if (last) {
      const who = run.players.length > 1 && last.player ? `${last.player.name}: ` : '';
      caption(ctx, `${who}${Math.round(last.score)} Punkte`, w / 2, 140, 24, '#fff', 'center');
      starsRow(ctx, w / 2, 178, last.stars, 13, '#fff');
    }
    const many = run.players.length > 1;
    if (many) {
      ctx.save(); ctx.translate(w / 2 - 260, 300); jersey(turn.player)(ctx, 70); ctx.restore();
      title(ctx, `${turn.player?.name ?? 'Gast'} ist dran`, w / 2 + 50, 300, 64, '#fff');
    }
    // Übung mit ablaufendem Ring
    ctx.save();
    ctx.translate(w / 2, many ? 500 : 400);
    ctx.beginPath();
    ctx.arc(0, 0, 108, -Math.PI / 2, -Math.PI / 2 + (Math.max(0, this.left) / run.plan.pause) * Math.PI * 2);
    ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.strokeStyle = '#fff'; ctx.stroke();
    turn.game.icon(ctx, 130);
    ctx.restore();
    title(ctx, turn.game.name, w / 2, many ? 660 : 580, 56, this.app.accentOf(turn.game) ?? c[1]);
    caption(ctx, `${LEVELS[turn.level - 1]} · ${run.plan.seconds} Sekunden`, w / 2, many ? 710 : 630, 22, tone(c[3], 85), 'center');
    text(ctx, String(Math.max(1, Math.ceil(this.left))), 120, 120, 64, '#fff', 'center', 0, 700);
    coachFigure.draw(ctx, 120, 1000, 380, { crop: 0.5 });
    super.draw(ctx);
  }
}

/** Kurzes Pausenzeichen (zwei Balken) für den Pause-Knopf. */
function pauseIcon(ctx, r) {
  ctx.fillStyle = '#fff';
  ctx.fillRect(-r * 0.3, -r * 0.36, r * 0.2, r * 0.72);
  ctx.fillRect(r * 0.1, -r * 0.36, r * 0.2, r * 0.72);
}

/** Angehalten: weiter oder das Training beenden (lange halten). */
export class TrainingPauseScene extends ButtonScene {
  constructor(app) {
    super(app);
    app.voice.say('Pause.');
  }
  layout() {
    const { w } = this.field;
    this.buttons = [
      new DwellButton({ x: w / 2 - 180, y: 560, r: 90, dwell: 1, color: this.app.palette()[1], icon: icons.speed(1), label: 'Weiter', onActivate: this.act(() => this.app.trainingResume()) }),
      new DwellButton({ x: w / 2 + 180, y: 560, r: 90, dwell: 3, icon: icons.close, label: 'Training beenden', onActivate: this.act(() => this.app.trainingEnd()) }),
    ];
  }
  draw(ctx) {
    const { w } = this.field;
    title(ctx, 'Pause', w / 2, 200, 80, '#fff');
    caption(ctx, 'Zum Beenden den Ball drei Sekunden auf das X legen', w / 2, 300, 22, '#fff', 'center');
    super.draw(ctx);
  }
}

/** Ende: was jedes Kind geschafft hat. */
export class TrainingEndScene extends ButtonScene {
  constructor(app, run) {
    super(app);
    this.run = run;
    this.rows = run.summary();
    app.sound.win?.();
    coachFigure.react('klatschen', 2.5);
    app.voice.say('Training geschafft! Super gemacht.');
  }
  layout() {
    const { w } = this.field;
    this.buttons = [
      new DwellButton({ x: w - 300, y: 870, r: 66, dwell: 1.5, color: this.app.palette()[1], icon: icons.replay, label: 'Nochmal', onActivate: this.act(() => this.app.trainingStart(this.run.plan)) }),
      new DwellButton({ x: w - 120, y: 870, r: 66, dwell: 1.5, icon: icons.home, label: 'Menü', onActivate: this.act(() => this.app.menu()) }),
    ];
  }
  draw(ctx) {
    const { w } = this.field;
    title(ctx, 'Training geschafft!', w / 2, 100, 70, '#fff');
    const total = Math.round(this.run.played / 60);
    caption(ctx, `${this.run.results.length} Runden · ${total} ${total === 1 ? 'Minute' : 'Minuten'} gespielt`, w / 2, 170, 24, '#fff', 'center');
    const rows = this.rows.slice(0, 8);
    const rowH = Math.min(78, 520 / Math.max(1, rows.length));
    const x0 = Math.max(80, w / 2 - 420);
    rows.forEach((r, i) => {
      const y = 260 + i * rowH;
      ctx.save(); ctx.translate(x0 + 30, y); jersey(r.player)(ctx, Math.min(30, rowH * 0.4)); ctx.restore();
      text(ctx, r.name, x0 + 80, y + 2, 32, '#fff', 'left', 0, 600);
      text(ctx, `${r.rounds} ${r.rounds === 1 ? 'Runde' : 'Runden'}`, x0 + 400, y + 2, 26, '#fff', 'left', 0, 500);
      text(ctx, `${r.score} Punkte`, x0 + 560, y + 2, 26, '#fff', 'left', 0, 500);
      star(ctx, x0 + 760, y, 14, '#fff');
      text(ctx, String(r.stars), x0 + 784, y + 2, 26, '#fff', 'left', 0, 600);
    });
    coachFigure.draw(ctx, 140, 1000, 420, { crop: 0.5 });
    super.draw(ctx);
  }
}

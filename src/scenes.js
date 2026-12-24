// Die Bildschirme rund ums Spielen: Hauptmenü, Schwerpunkt, Stufenwahl, Ergebnis, Profil.
import { DwellButton, icons, text, title, caption, star, glow, noGlow, tone, bubble, bubbleAbove, Confetti } from './ui.js';
import { BRAND } from './config.js';
import { tr, english } from './i18n.js';
import { ButtonScene, grid, medals, scoreKey, thresholds, LEVEL_NAMES, SPEEDS, initial, jersey } from './scenebase.js';
import { todaysMissions, nextChest, openTasks } from './quests.js';
import { taskIcon } from './taskicons.js';
import { nextGoals, weekLeader, spokenGoal } from './goals.js';
import { memories, INTRO, INTRO_GO, DONATE, DONATE_SHORT } from './coach.js';
import { sentences } from './sound.js';
import { cheer } from './cheers.js';
import { pickInvitation, weekday, clock } from './matches.js';
import { coachFigure } from './coachfigure.js';
import { careerState } from './career.js';
import { rankOf, BADGES, badgeProgress, weekStart, dayBefore } from './profile.js';
import { IdleWatch } from './idle.js';
import { pauseLight } from './colorguard.js';
import { badgeArt } from './badgeart.js';
import { UnlockShow, entrySay } from './unlockshow.js';
import { IntroVideo } from './introvideo.js';
import { pairCategory } from './games/index.js';
import { barsIcon } from './stats.js';
import { career, stopwatch, duel, sunny, levelStars, speedArrows, endless } from './iconart.js';

export { PlayScene } from './play.js';
export { medals } from './scenebase.js';



/** Untertitel im Menü: welche Station als Nächstes dran ist. */
function careerSub(app) {
  const { current, finished } = careerState(app.profile, app.categories);
  return finished ? 'alles geschafft' : `Station ${current + 1} von 30`;
}



export { initial }; // Anfangsbuchstabe eines Spielers als Symbol (liegt in scenebase.js)

/** Rang-Leiste: Rangname, Balken bis zum nächsten Rang, Punkte. */
export function drawRank(ctx, profile, x, y, width, colors) {
  const rank = rankOf(profile.xp);
  text(ctx, rank.name, x, y, 28, tone(colors[1], 82), 'left', 0, 600);
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.moveTo(x, y + 36); ctx.lineTo(x + width, y + 36); ctx.stroke();
  ctx.strokeStyle = colors[1];
  ctx.beginPath(); ctx.moveTo(x, y + 36); ctx.lineTo(x + Math.max(1, width * rank.progress), y + 36); ctx.stroke();
  text(ctx, rank.next ? `${profile.xp} / ${rank.next}` : `${profile.xp} Punkte`, x + width, y, 24, '#fff', 'right', 0, 500);
}

export class MenuScene extends ButtonScene {
  backdrop = true; // Bild der Vereinsanlage als Hintergrund

  layout() {
    const { app } = this;
    const { w } = this.field;
    const colors = app.palette();
    const daily = app.daily();
    const items = [
      ...app.menuCategories.map((cat) => ({
        name: cat.name, icon: cat.games[0].icon, color: app.accentOf(cat),
        sub: cat.games.length > 1 ? `${cat.games.length} Übungen` : '',
        go: () => app.category(cat),
      })),
      { name: 'Karriere', icon: career, sub: careerSub(app), go: () => app.career(), white: true },
      { name: 'Training', icon: stopwatch, sub: 'alles am Stück', go: () => app.sessionSetup(), white: true },
      { name: 'Heute', icon: sunny(daily.icon), sub: app.profile.daily === app.today() ? daily.name : `${daily.name} · Punkte x2`, go: () => app.levels(daily), white: true },
      { name: 'Zu zweit', icon: pairArt, sub: 'miteinander und Duell', go: () => app.pair(), white: true },
    ];
    // Oben die fünf Schwerpunkte, darunter Karriere, Training, Heute und Duell
    this.buttons = grid(items, w, (item, x, y, r, i) => new DwellButton({
      x, y, r,
      color: item.white ? '#fff' : item.color ?? colors[i % colors.length],
      icon: item.icon, label: item.name, sub: item.sub,
      onActivate: this.act(item.go),
    }), 5);
    // Neuigkeiten für diesen Spieler (z. B. „Lotta hat deinen Rekord geknackt“): einmal zeigen und vorlesen
    const p = app.profile;
    if (p.news?.length) {
      this.news = p.news;
      p.news = [];
      app.save();
    }
    // Einmal je Woche den Sieger der Vorwoche ausrufen
    const week = weekStart(app.today());
    if (app.config.weekSeen !== week) {
      this.champion = app.config.weekSeen ? weekLeader(app.config.profiles, dayBefore(week)) : null;
      app.config.weekSeen = week;
      app.save();
      if (this.champion) app.voice.say('Hier ist der Sieger der letzten Woche!');
    }
    // Spieler-Button oben rechts: führt zu Rang und Abzeichen
    this.buttons.push(new DwellButton({
      x: w - 82, y: 84, r: 50, color: app.profile.kit === 'weiss' ? '#1f5fbf' : '#fff', icon: jersey(app.profile),
      onActivate: this.act(() => app.profileScene()),
    }));
    // Schatzkiste unten rechts: führt zu den Tagesaufgaben und der Sammlung
    this.buttons.push(new DwellButton({
      x: w - 76, y: 934, r: 50, color: colors[0], icon: icons.chest,
      onActivate: this.act(() => app.collection()),
    }));
  }

  update(dt, ball) {
    super.update(dt, ball);
    // Beim ersten Mal stellt sich der Trainer vor – erst, wenn das Menü wirklich zu sehen ist
    const p = this.app.profile;
    if (!this.intro && p && !p.metCoach && !this.app.engine.paused) {
      this.intro = sentences(INTRO);
      this.introGo = sentences(INTRO_GO);
      this.introAt = this.time;
      p.metCoach = true;
      this.app.save();
      // Am liebsten als Video (Robin spricht selbst); geht das nicht, die gezeichnete Figur mit Stimme.
      // Ist Robin ausgeschaltet, kein Video – nur Stimme und Sprechblasen.
      if (typeof document !== 'undefined' && !coachFigure.hidden) {
        this.video = new IntroVideo();
        this.video.start().then((ok) => {
          if (ok && english) this.app.voice.say(`${INTRO} ${INTRO_GO}`); // Video stumm, englische Aufnahme
          if (ok) return;
          this.video = null;
          this.introAt = this.time;
          this.app.voice.say(`${INTRO} ${INTRO_GO}`);
        });
      } else this.app.voice.say(`${INTRO} ${INTRO_GO}`);
    }
    // 20 Sekunden ohne Ballbewegung: Leerlauf mit Vereinslogo und Spielplan
    // (nicht während Robins Vorstellung – die Zeit danach zählt neu)
    this.idle ??= new IdleWatch();
    if (this.introActive() || this.introGoActive()) this.idle = new IdleWatch();
    else if (this.idle.update(dt, ball)) this.app.idle();
  }

  /** Menü verlassen: Robins Vorstellungsvideo anhalten, sonst spricht er weiter über die nächste Ansage. */
  leave() { this.video?.stop(); }

  /** Läuft gerade die Vorstellung des Trainers? */
  introActive() {
    if (this.video) return !this.video.done;
    return !!this.intro && this.time - this.introAt < this.intro.length * 4.5;
  }

  /** … und die Sätze danach, wie es losgeht? */
  introGoActive() { return !this.video && !!this.intro && !this.introActive() && this.time - this.introAt < this.intro.length * 4.5 + this.introGo.length * 3; }

  /** Was der Trainer gerade sagt, mit Geste: wechselt alle paar Sekunden. Liefert [Satz, Geste]. */
  line() {
    const { app } = this;
    const p = app.profile;
    const today = app.today();
    // Vorstellung beim ersten Mal: Satz für Satz in der Sprechblase
    if (this.video && this.introActive()) return [this.video.caption(), 'neutral'];
    if (this.introActive()) {
      const i = Math.floor((this.time - this.introAt) / 4.5);
      return [this.intro[i], ['jubel', 'zeigt', 'daumen'][i] ?? 'neutral'];
    }
    // danach (Robin wird wieder klein): wie es losgeht
    if (this.introGoActive()) {
      const i = Math.floor((this.time - this.introAt - this.intro.length * 4.5) / 3);
      return [this.introGo[i], ['zeigt', 'daumen', 'jubel'][i] ?? 'neutral'];
    }
    // Begrüßung und Erinnerungen an das letzte Training, dann der Hinweis zur Bedienung
    this.memo ??= memories(p, app.games, app.categories, today, new Date().getHours());
    const lines = [[this.memo[0], 'daumen'], ['Lege den Ball auf einen Kreis', 'zeigt'], ...this.memo.slice(1, 3).map((m) => [m, 'neutral'])];
    // Montags (oder beim ersten Start der Woche): Wer hat die letzte Woche gewonnen?
    if (this.champion) lines.unshift([`Sieger der letzten Woche: ${this.champion.name}!`, 'klatschen']);
    if (this.news) lines.unshift(...this.news.map((n) => [n, 'neutral']));
    const quest = todaysMissions(p, app.categories, today);
    {
      const open = openTasks(quest), box = nextChest(quest), m = open[0];
      if (m) lines.push([`${m.text}${m.target > 1 && m.n ? ` (${m.n.toLocaleString('de-DE')} von ${m.target.toLocaleString('de-DE')})` : ''}`, 'zeigt']);
      lines.push([open.length === 1 ? `Nur noch eine Aufgabe bis zur ${box.dat}!` : `Noch ${open.length} Aufgaben bis zur ${box.dat}`, 'daumen']);
    }
    const leader = weekLeader(app.config.profiles, today);
    if (leader === p) lines.push(['Du trägst die Krone der Woche!', 'jubel']);
    else if (leader) lines.push([`${leader.name} führt diese Woche – hol dir die Krone!`, 'neutral']);
    if (p.daily !== today) lines.push([`Heute doppelte Punkte bei „${app.daily().name}“`, 'daumen']);
    if (p.days.streak >= 2) lines.push([`${p.days.streak} Tage in Folge – stark!`, 'klatschen']);
    return lines[Math.floor(this.time / 4) % lines.length];
  }

  draw(ctx) {
    // Kopf: Vereinslogo (falls vorhanden) links, daneben der Name in zwei Zeilen
    const { app } = this;
    const logo = app.logo;
    const { w } = this.field;
    const c = app.palette();
    const size = 150;
    // Logo und Schriftzug zusammen stehen mittig auf der Feldachse
    const cx = logo ? w / 2 + 110 : w / 2;
    if (logo) {
      const k = Math.min(size / logo.width, size / logo.height);
      const lw = logo.width * k, lh = logo.height * k;
      ctx.drawImage(logo, cx - 330 - size / 2 - lw / 2, 118 - lh / 2, lw, lh);
    }
    title(ctx, 'TC Blau-Weiss', cx, 78, 66, '#fff');
    title(ctx, 'Hockey Akademie', cx, 160, 66, c[0]);
    const crowned = weekLeader(app.config.profiles, app.today()) === app.profile;
    caption(ctx, `${BRAND.club}  ·  ${app.profile.name}${app.profile.number ? ` Nr. ${app.profile.number}` : ''}, ${rankOf(app.profile.xp).name}`, cx, 222, 22, '#fff', 'center');

    // Die Aufnäher stehen ruhig in zwei Reihen (kein Schweben: das machte das Bild unruhig)
    this.buttons.forEach((b) => b.draw(ctx));
    // Wer die Woche anführt, trägt eine Krone schräg auf seinem Spieler-Knopf
    if (crowned) { ctx.save(); ctx.translate(w - 82 + 30, 84 - 46 + Math.sin(this.time * 2) * 1.5); ctx.rotate(0.38); pauseLight(() => icons.crown(ctx, 46)); ctx.restore(); }
    // Der Trainer schaut unten links über den Feldrand (unter den Aufnähern ist nur ein flacher Streifen frei)
    const [say, pose] = this.line();
    // Er spricht nur den ersten Satz (die Begrüßung); die weiteren Zeilen wechseln still in der Sprechblase
    if (this.introActive() || this.introGoActive()) coachFigure.sayOnce(say, pose); // bei der Vorstellung bewegt sich der Mund zu jedem Satz
    else if (!this.greeted) { coachFigure.sayOnce(say, pose); this.greeted = true; } else coachFigure.note(say);
    // Bei der Vorstellung steht der Trainer groß im Bild, danach wieder klein am Rand
    this.big = (this.big ?? 0) + ((this.introActive() ? 1 : 0) - (this.big ?? 0)) * 0.08;
    const k = this.big;
    // dabei tritt das Menü dahinter zurück, damit Robin und seine Sprechblase klar zu sehen sind
    if (k > 0.01) { ctx.fillStyle = `rgba(4,10,28,${(0.72 * k).toFixed(3)})`; ctx.fillRect(0, 0, this.field.w, this.field.h); }
    const clip = this.video && this.introActive() ? this.video.frame() : null;
    // Bei der Vorstellung steht Robin in der Mitte, die Sprechblase mittig über seinem Kopf
    const cxR = 92 + (w / 2 - 92) * k;
    if (clip) {
      const h = 820, wv = (h * clip.width) / clip.height;
      ctx.drawImage(clip, w / 2 - wv / 2, 1010 - h, wv, h);
    } else coachFigure.draw(ctx, cxR, 1000, 420 + 380 * k, { crop: 0.42 + 0.2 * k });
    if (k > 0.5) pauseLight(() => bubbleAbove(ctx, say, w / 2, clip ? 210 : 1000 - (420 + 380 * k) * 0.95, 32, 24, w - 24));
    else bubble(ctx, say, 196 + (cxR + 120 - 196) * k, 910 - 640 * k, 26 + 6 * k);
    // Schatzsuche unten rechts, neben dem Kisten-Knopf: die drei Aufgaben als Bilder (erledigte mit Haken)
    const quest = todaysMissions(app.profile, app.categories, app.today());
    const open = openTasks(quest).length;
    const qx = w - 290;
    caption(ctx, open === 1 ? 'Noch 1 Aufgabe bis zur Kiste' : `Noch ${open} Aufgaben bis zur Kiste`, qx, 880, 22, '#fff', 'center');
    quest.list.forEach((m, i) => {
      const x = qx + (i - 1) * 64, y = 936;
      if (m.n >= m.target) {
        ctx.beginPath();
        ctx.moveTo(x - 14, y + 1); ctx.lineTo(x - 4, y + 12); ctx.lineTo(x + 15, y - 11);
        ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      taskIcon(m, app.categories)(ctx, 34);
      ctx.restore();
    });
  }
}

/** Die Übungen eines Schwerpunkts. */
export class CategoryScene extends ButtonScene {
  backdrop = true;

  constructor(app, cat) {
    super(app);
    this.cat = cat;
  }
  layout() {
    const color = this.app.accentOf(this.cat);
    this.buttons = grid(this.cat.games, this.field.w, (game, x, y, r) => new DwellButton({
      x, y: y - 40, r,
      color,
      icon: game.icon, label: game.name,
      sub: '★'.repeat(this.app.profile.stats.best[game.id] || 0),
      onActivate: this.act(() => this.app.levels(game)),
    }));
    this.buttons.push(new DwellButton({
      x: 110, y: 890, r: 62, icon: icons.back, onActivate: this.act(() => this.app.menu()),
    }));
  }
  draw(ctx) {
    title(ctx, this.cat.name, this.field.w / 2, 130, 86, this.app.accentOf(this.cat));
    super.draw(ctx);
  }
}

/** Symbol für „Zu zweit“: zwei Spieler links und rechts, dazwischen der Pass. */
function pairArt(ctx, r) {
  ctx.save();
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'hsl(222 80% 30%)';
  ctx.strokeStyle = 'hsl(222 80% 30%)';
  ctx.lineCap = 'round';
  for (const [y, dir] of [[-0.48, 1], [0.48, -1]]) {
    ctx.beginPath(); ctx.arc(0, r * y - dir * r * 0.06, r * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, r * y + dir * r * 0.15, r * 0.2, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.setLineDash([r * 0.08, r * 0.07]);
  ctx.lineWidth = r * 0.06;
  ctx.beginPath(); ctx.moveTo(-r * 0.12, r * 0.22); ctx.lineTo(r * 0.12, -r * 0.22); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(r * 0.12, -r * 0.22, r * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** „Zu zweit“: Spiele miteinander, das Duell, wer mitspielt und auf welcher Seite ein Kind steht. */
export class PairScene extends ButtonScene {
  backdrop = true;

  layout() {
    const { app } = this;
    const { w } = this.field;
    const cat = pairCategory;
    const color = app.accentOf(cat);
    const best = app.config.pairBest ?? {};
    const items = [...cat.games, { id: 'duell', name: 'Duell', icon: duel }];
    this.buttons = grid(items, w, (game, x, y, r) => new DwellButton({
      x, y: y - 30, r,
      color: game.id === 'duell' ? '#fff' : color,
      icon: game.icon, label: game.name,
      sub: game.id === 'duell' ? 'gegeneinander' : best[game.id] ? `${best[game.id].score} · ${best[game.id].names}` : '★'.repeat(app.profile.stats.best[game.id] || 0),
      onActivate: this.act(() => (game.id === 'duell' ? app.duelSetup() : app.levels(game))),
    }));
    this.buttons.push(new DwellButton({ x: 110, y: 890, r: 62, icon: icons.back, onActivate: this.act(() => app.menu()) }));
    // Mitspieler: ein anderer Spieler auf diesem Gerät oder Gast
    const others = app.config.profiles.filter((p) => p !== app.profile);
    const partner = app.partnerName();
    this.buttons.push(new DwellButton({
      x: w - 440, y: 885, r: 44, color: '#fff', icon: (ctx, rr) => initialIcon(ctx, rr, partner),
      label: `Mit: ${partner}`,
      onActivate: this.act(() => {
        const ids = [...others.map((p) => p.id), null];
        const i = ids.indexOf(others.some((p) => p.id === app.config.pairPartner) ? app.config.pairPartner : null);
        app.config.pairPartner = ids[(i + 1) % ids.length];
        app.save();
        this.layout();
      }),
    }));
    // Kinderseite: größere Ziele und mehr Zeit für die Seite, auf der das Kind steht
    const kid = ['links', 'rechts'].includes(app.config.pairKid) ? app.config.pairKid : 'aus';
    this.buttons.push(new DwellButton({
      x: w - 170, y: 885, r: 44, color: kid === 'aus' ? app.palette()[2] : '#fff', icon: kidIcon(kid),
      label: { aus: 'Kinderseite: aus', links: 'Kinderseite: links', rechts: 'Kinderseite: rechts' }[kid],
      onActivate: this.act(() => {
        app.config.pairKid = { aus: 'links', links: 'rechts', rechts: 'aus' }[kid];
        app.save();
        this.layout();
      }),
    }));
  }

  draw(ctx) {
    const { w } = this.field;
    const cat = pairCategory;
    title(ctx, 'Zu zweit', w / 2, 110, 80, this.app.accentOf(cat));
    text(ctx, 'Stellt euch links und rechts neben das Bild und spielt euch den Ball quer hinüber zu.', w / 2, 168, 24, '#dbe6ff', 'center', 0, 500);
    super.draw(ctx);
  }
}

/** Anfangsbuchstabe des Mitspielers (dunkel auf weißem Knopf). */
function initialIcon(ctx, r, name) {
  text(ctx, (name || '?')[0].toUpperCase(), 0, r * 0.06, r * 0.9, 'hsl(222 80% 30%)', 'center', 0, 700);
}

/** Kinderseite: Feld mit einem kleinen Kopf links oder rechts (aus: beide gleich groß). */
const kidIcon = (kid) => (ctx, r) => {
  const ink = kid === 'aus' ? '#ffffff' : 'hsl(222 80% 30%)';
  ctx.save();
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = r * 0.06;
  ctx.strokeRect(-r * 0.42, -r * 0.5, r * 0.84, r);
  for (const [x, side] of [[-0.62, 'links'], [0.62, 'rechts']]) {
    const k = kid === side ? 0.62 : 1;
    ctx.beginPath(); ctx.arc(r * x, 0, r * 0.15 * k, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
};

/** Stufenwahl. opts: title, sub(level) = Zeile unter dem Button, onPick(level), onBack(). */
export class LevelScene extends ButtonScene {
  backdrop = true;

  constructor(app, opts) {
    super(app);
    this.opts = opts;
  }
  layout() {
    const { w } = this.field;
    const colors = this.app.palette();
    const r = Math.min(140, w * 0.125);
    this.buttons = [1, 2, 3].map((level) => new DwellButton({
      x: (w / 3) * (level - 0.5), y: 480, r,
      color: this.opts.color ?? colors[level - 1],
      icon: levelStars(level), label: LEVEL_NAMES[level - 1],
      sub: this.opts.sub?.(level) ?? '',
      onActivate: this.act(() => this.opts.onPick(level)),
    }));
    this.buttons.push(new DwellButton({
      x: 110, y: 870, r: 70, icon: icons.back, onActivate: this.act(() => this.opts.onBack()),
    }));
    // Freies Spiel ein/aus: ohne Punkte, ohne Herzen, ohne Zeit
    if (this.opts.free) {
      const on = !!this.app.freePlay;
      this.buttons.push(new DwellButton({
        x: w / 2, y: 790, r: 56, color: on ? '#ffffff' : colors[2], icon: endless,
        label: on ? 'Freies Spiel: an' : 'Freies Spiel: aus',
        onActivate: this.act(() => { this.app.freePlay = !on; this.layout(); }),
      }));
    }
    // Tempo-Button: schaltet reihum Langsam, Normal, Schnell.
    const speed = this.app.config.speed;
    this.buttons.push(new DwellButton({
      x: w - 130, y: 830, r: 70, color: colors[3], icon: speedArrows(speed + 1),
      label: SPEEDS[speed].name,
      onActivate: this.act(() => {
        this.app.config.speed = (speed + 1) % SPEEDS.length;
        this.app.save();
        this.layout();
      }),
    }));
  }
  draw(ctx) {
    title(ctx, this.opts.title, this.field.w / 2, 140, 86, this.opts.color ?? this.app.palette()[1]);
    ctx.globalAlpha = this.pulse();
    caption(ctx, this.opts.free && this.app.freePlay ? 'Freies Spiel: ohne Punkte, ohne Herzen, ohne Zeit – wähle eine Stufe' : 'Wähle eine Stufe', this.field.w / 2, 240, 22, '#fff', 'center');
    ctx.globalAlpha = 1;
    super.draw(ctx);
  }
}

/** Bestwert-Zeile für die Stufenwahl eines Spiels. */
export function bestLabel(app, game, level) {
  const best = app.profile.highscores[scoreKey(app, game, level)];
  return best ? `${'★'.repeat(medals(game, best, level))} Rekord ${best}`.trim() : '';
}

/** Zeilen für das, was eine Runde eingebracht hat: Punkte fürs Profil, Rangaufstieg, neue Abzeichen. */
export function rewardLines(rewards, profile) {
  if (!rewards || !profile) return [];
  if (rewards.practice) return ['Übungsmodus: zählt nicht fürs Profil', ...(rewards.badges ?? []).map((b) => `Zum Ausprobieren: ${b.name}`)];
  const lines = [`+${rewards.xp} Punkte${rewards.dailyBonus ? ' (Tagesbonus x2)' : ''}`];
  if (rewards.rankUp) lines.push(`Aufstieg: ${rankOf(profile.xp).name}!`);
  // Das Wichtigste zuerst: Im Ergebnis ist nur Platz für vier Zeilen.
  if (rewards.chest) lines.push(`${rewards.chest.name}! +${rewards.chest.xp} Punkte${rewards.chest.items?.length ? ` · neu: ${rewards.chest.items.map((t) => t.name).join(', ')}` : ''}`);
  for (const m of rewards.missions ?? []) lines.push(`${rewards.jokers?.includes(m) ? 'Joker! ' : ''}Aufgabe geschafft: ${m}`);
  for (const b of rewards.badges ?? []) lines.push(`Neues Abzeichen: ${b.name}`);
  return lines;
}

/** Zählt gespielte Übungen; alle zehn ist der Leitspruch dran. */
export function mottoDue(app, rounds) {
  app.mottoCount = (app.mottoCount || 0) + rounds;
  if (app.mottoCount < 10) return false;
  app.mottoCount = 0;
  return true;
}

/** Nach jeder fünfzehnten Übung (ohne Spielankündigung) kommt der Hinweis auf den Förderverein. */
export function donateDue(app) {
  app.donateCount = (app.donateCount || 0) + 1;
  if (app.donateCount < 15) return false;
  app.donateCount = 0;
  return true;
}

/** Ergebnis einer einzelnen Übung. r = { game, level, score, best, record, stars, rewards } */
export class ResultScene extends ButtonScene {
  constructor(app, r) {
    super(app);
    Object.assign(this, r);
    this.lines = rewardLines(r.rewards, app.profile).slice(0, 4);
    if (r.career) {
      // Karriere: geschafft oder wie viele Sterne fehlen
      const c = r.career;
      this.lines.unshift(c.ok ? (c.first ? `Station ${c.station.i + 1} geschafft!${c.next ? ` Weiter zu Station ${c.next.i + 1}` : ' Alle Stationen geschafft!'}` : `Station ${c.station.i + 1} wieder geschafft`)
        : `Für Station ${c.station.i + 1} brauchst du ${c.need === 1 ? 'einen Stern' : `${c.need} Sterne`} – nochmal!`);
      this.lines = this.lines.slice(0, 4);
    }
    // Was als Nächstes in Reichweite liegt, sagt der Trainer in seiner Sprechblase
    const goals = nextGoals(app.profile, app.config.profiles, { score: r.score, stars: r.stars, thresholds: thresholds(r.game, r.level) }, app.categories, app.today());
    this.goals = (app.practice() ? goals.filter((g) => g.includes('Stern')) : goals).slice(0, 3);
    this.accent = app.accentOf(r.game) ?? app.palette()[1];
    this.party = r.record || r.stars === 3 || r.rewards?.rankUp ? new Confetti(app.engine.field.w, [...app.worldPalette(), '#fff']) : null;
    // Neue Abzeichen: groß hereinfliegen lassen, nacheinander, mit Fanfare
    this.unlock = new UnlockShow(app, r.rewards?.badges, 0.6, r.rewards?.chest ? [r.rewards.chest] : []);
    // Gesprochen wird ohne Zahlen und Namen: ein Spruch zum Ergebnis, dazu Aufstieg und Abzeichen
    // Karriere nicht bestanden: nicht „Geschafft!“ sagen, sondern laut, wie viele Sterne fehlen
    this.fail = !!(r.career && !r.career.ok);
    this.head = r.record ? 'Neuer Rekord!' : this.fail ? 'Nochmal!' : r.stars ? 'Geschafft!' : 'Fertig!';
    const careerSay = r.career ? (r.career.ok ? (r.career.first ? 'Station geschafft! Weiter geht’s.' : 'Station wieder geschafft.') : `Du brauchst ${['einen Stern', 'zwei Sterne', 'drei Sterne'][Math.min(3, r.career.need) - 1]}. Nochmal!`) : '';
    const said = [r.record ? cheer('record') : this.head];
    if (careerSay) said.push(careerSay);
    said.push(cheer(r.stars ? `stars${Math.min(3, r.stars)}` : r.record ? '' : 'none'));
    const rw = r.rewards ?? {};
    if (rw.rankUp) said.push(`Du bist jetzt ${rankOf(app.profile.xp).name}!`, cheer('club'));
    // Abzeichen werden einzeln angesagt – genau dann, wenn sie groß ins Bild fliegen (siehe unten)
    const head = said.length;
    const badgeSays = this.unlock.entries.map(entrySay);
    for (const m of (rw.missions ?? []).slice(0, 2)) said.push(`${rw.jokers?.includes(m) ? 'Joker! ' : ''}Aufgabe geschafft: ${m}.`);
    // Was als Nächstes in Reichweite liegt – und fast immer noch ein Blau-Weiss-Spruch obendrauf
    const goal = rw.badges?.length || rw.chest ? '' : spokenGoal(app.profile, app.config.profiles, { score: r.score, stars: r.stars, thresholds: thresholds(r.game, r.level) }, app.today());
    if (goal) said.push(goal);
    // Ab und zu: Einladung zum nächsten Spiel der ersten Herren oder Damen (data/spiele.csv).
    // Dann ist die Ansage davor ganz kurz, und eine Spielankündigung fliegt ins Bild.
    // nicht, wenn ein Abzeichen kommt – dann gehört der Bildschirm der Abzeichen-Show
    const invite = rw.badges?.length || rw.chest ? null : pickInvitation(app.matches ?? []);
    if (invite) {
      said.length = 0;
      said.push(r.record ? 'Neuer Rekord!' : this.fail ? careerSay : r.stars ? ['Ein Stern!', 'Zwei Sterne!', 'Drei Sterne!'][Math.min(3, r.stars) - 1] : this.head, invite.say);
      this.invite = invite.match;
    } else if (donateDue(app)) {
      // ab und zu: Hinweis auf den Förderverein
      said.push(DONATE);
      this.goals = [DONATE_SHORT, ...this.goals].slice(0, 3);
    } else if (!rw.rankUp && Math.random() < 0.75) said.push(cheer('after'));
    // nach jeder zehnten Übung ganz zum Schluss der Leitspruch
    if (mottoDue(app, 1)) said.push(cheer('motto'));
    this.linesAt = 1.2; // ab wann die Zeilen fürs Profil erscheinen
    if (!badgeSays.length) { app.voice.say(said.filter(Boolean).join(' ')); return; }
    // Mit Abzeichen: Ansage und Bild laufen im selben Takt
    const start = said.slice(0, head).filter(Boolean).join(' ');
    const rest = said.slice(head).filter(Boolean).join(' ');
    const wait = (s) => new Promise((res) => setTimeout(res, s * 1000));
    const here = () => app.engine.scene === this;
    this.unlock.wait();
    this.linesAt = Infinity;
    (async () => {
      await Promise.all([app.voice.say(start), wait(1.6)]); // erst Sterne und Punkte, dann die Abzeichen
      for (const [i, line] of badgeSays.entries()) {
        if (!here()) return;
        this.unlock.cue(i, this.time);
        const at = this.unlock.speakAt(i);
        await wait(at); // gesprochen wird, sobald das Abzeichen eingeschlagen ist oder das Fundstück da ist
        if (!here()) return;
        // es bleibt stehen, bis der Satz zu Ende ist; dann blendet es aus und das nächste kommt
        await Promise.all([app.voice.say(line), wait(this.unlock.per(i) - at - 0.35)]);
        this.unlock.release(i, this.time);
        await wait(0.4);
      }
      if (!here()) return;
      this.linesAt = this.time;
      if (rest) app.voice.say(rest);
    })();
  }
  /** Spielankündigung: Karte fliegt von rechts ins Bild, mit Logo, Gegner, Tag und Uhrzeit. */
  drawInvite(ctx) {
    const m = this.invite;
    const t = this.time - 0.8;
    if (t <= 0) return;
    const { w } = this.field;
    const e = 1 - (1 - Math.min(1, t / 0.7)) ** 3;          // weich hereinfliegen
    const cw = 500, ch = 250, x = w - 290 + (1 - e) * 600, y = 470;
    if (t > 0.5 && !this.inviteParty) this.inviteParty = new Confetti(w, ['#ffffff', '#2a63d4', '#9fc0ff'], 60);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(this.time * 1.6) * 0.012 - (1 - e) * 0.2);
    // Karte
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 26);
    const g = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2);
    g.addColorStop(0, '#2a63d4');
    g.addColorStop(1, '#122f7a');
    ctx.fillStyle = g;
    glow(ctx, '#9fc0ff', 30);
    ctx.fill();
    noGlow(ctx);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    // Schild oben: HEIMSPIEL oder AUSWÄRTSSPIEL, pulsiert
    const label = m.home ? 'HEIMSPIEL' : 'AUSWÄRTSSPIEL';
    const s = 1 + 0.05 * Math.sin(this.time * 6);
    ctx.save();
    ctx.translate(0, -ch / 2);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.roundRect(-130, -24, 260, 48, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    text(ctx, label, 0, 1, 28, '#122f7a', 'center', 0, 700);
    ctx.restore();
    // Logo – gegen – Gegner
    const logo = this.app.logo;
    if (logo) pauseLight(() => { const k = 92 / Math.max(logo.width, logo.height); ctx.drawImage(logo, -cw / 2 + 28, -62, logo.width * k, logo.height * k); });
    text(ctx, `Erste ${m.team}`, 40, -36, 34, '#ffffff', 'center', 0, 700);
    text(ctx, `gegen ${m.opponent}`, 40, 6, 34, '#ffffff', 'center', 0, 700);
    text(ctx, `${weekday(m)} · ${clock(m)}`, 0, 62, 28, '#dbe6ff', 'center', 0, 600);
    text(ctx, m.home ? 'bei uns in der Halle – komm vorbei!' : 'auswärts – Daumen drücken!', 0, 98, 24, '#dbe6ff', 'center', 0, 500);
    // ein Hockeyball rollt an der Unterkante hin und her
    const bx = Math.sin(this.time * 1.8) * (cw / 2 - 40), by = ch / 2 + 2;
    ctx.beginPath();
    ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#122f7a';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx, by, 7, this.time * 6, this.time * 6 + 2);
    ctx.stroke();
    ctx.restore();
    if (this.inviteParty) { this.inviteParty.update(1 / 60); this.inviteParty.draw(ctx); }
  }

  layout() {
    const { w } = this.field;
    const colors = this.app.palette();
    this.buttons = [
      new DwellButton({
        x: w - 280, y: 835, r: 72, color: colors[0], icon: icons.replay, label: 'Nochmal',
        onActivate: this.act(() => this.app.play(this.game, this.level, { quick: true, career: this.career?.station.i })),
      }),
      new DwellButton({
        x: w - 105, y: 835, r: 72, color: colors[2], icon: this.career ? career : icons.home, label: this.career ? 'Karte' : 'Menü',
        onActivate: this.act(() => (this.career ? this.app.career() : this.app.menu())),
      }),
    ];
  }
  update(dt, ball) {
    // während der Abzeichen-/Schatz-Show sind Nochmal und Menü gesperrt (sonst bricht ein ruhender Ball sie ab)
    if (this.unlock.active(this.time)) { this.time += dt; this.party?.update(dt); return; }
    super.update(dt, ball);
    this.party?.update(dt);
    // jeder Stern, der einschlägt, klingt – jeder etwas höher
    const lit = Math.min(this.stars, Math.max(0, Math.floor((this.time - 0.3) / 0.35) + 1));
    if (lit > (this.litStars ?? 0)) { this.litStars = lit; this.app.sound.pop?.(lit + 1); }
  }
  draw(ctx) {
    const cx = this.field.w / 2;
    const c = this.app.palette();
    title(ctx, this.head, cx, 100, 75, this.record ? c[0] : c[1]);
    // Drei Sterne, die nacheinander aufleuchten
    for (let i = 0; i < 3; i++) {
      const on = i < this.stars && this.time > 0.3 + i * 0.35;
      // jeder Stern schlägt groß ein und setzt sich; offene Sterne bleiben als blasse Form stehen
      const grow = on ? Math.min(1, (this.time - 0.3 - i * 0.35) / 0.28) : 1;
      star(ctx, cx + (i - 1) * 150, 230 - (i === 1 ? 20 : 0), 58 * (on ? 1 + 0.9 * (1 - grow) ** 2 : 1), on ? '#ffffff' : 'rgba(255,255,255,0.28)', on ? (1 - grow) * 0.5 : 0);
    }
    // Die Punktzahl zählt hoch
    text(ctx, Math.round(this.score * Math.min(1, this.time / 1.2)), cx, 395, 150, '#fff', 'center', 10, 600);
    const held = this.held != null ? `${this.heldLabel ?? 'Durchgehalten'} ${Math.floor(this.held / 60)}:${String(Math.floor(this.held % 60)).padStart(2, '0')}` : null;
    const kmh = this.topSpeed > 3 ? `${this.speedRecord ? 'Tempo-Rekord' : 'Schnellster Ball'} ${this.topSpeed.toFixed(1).replace('.', ',')} km/h` : null;
    const kpi = this.game.kpi && this.hits ? `${this.hits} ${this.game.kpi}${this.hits >= this.hitGoal ? ' – Ziel geschafft!' : ''}` : null;
    // die gezählten Wechsel oder Treffer stehen als eigene große Zeile unter den Punkten
    if (kpi) text(ctx, kpi, cx, 500, 40, '#fff', 'center', 0, 600);
    const down = kpi ? 48 : 0;
    const touches = this.touches ? `${this.touches} Ballkontakte` : null;
    const facts = [held, this.best ? `Rekord ${this.best}` : null, touches, kmh].filter(Boolean);
    if (facts.length) caption(ctx, facts.join('  ·  '), cx, 500 + down, 22, '#fff', 'center');

    // Was es fürs Profil gab, erscheint Zeile für Zeile
    const narrow = this.field.w < 1300; // schmales Feld: weniger Zeilen, kürzerer Rang, kleinerer Trainer
    this.lines.slice(0, narrow ? 3 : 4).forEach((line, i) => {
      if (this.time < this.linesAt + i * 0.5) return;
      text(ctx, line, cx, 562 + down + i * 40, 28, '#fff', 'center', 0, 500);
    });
    // Der Trainer steht groß unten links, Rang und Sprechblase rechts neben ihm.
    // Er reagiert aufs Ergebnis und spricht dann die nächsten Ziele an.
    drawRank(ctx, this.app.profile, narrow ? 360 : 420, 880, narrow ? Math.max(150, this.field.w - 280 - 72 - 30 - 360) : 300, c);
    if (!this.reacted) {
      coachFigure.react(this.stars >= 2 || this.record ? 'klatschen' : this.stars ? 'daumen' : 'nachdenklich', 2);
      this.reacted = true;
    }
    const from = Math.max(2, this.linesAt + 0.8); // die Sprechblase kommt nach den Zeilen
    const goal = this.goals.length && this.time > from ? this.goals[Math.floor((this.time - from) / 3.5) % this.goals.length] : null;
    if (goal) { if (!this.spoke) { coachFigure.sayOnce(goal); this.spoke = true; } else coachFigure.note(goal); }
    coachFigure.draw(ctx, narrow ? 170 : 205, 1000, narrow ? 560 : 700, { crop: 0.56 });
    if (goal && !this.invite) (narrow ? bubbleAbove(ctx, goal, 360, 772, 24, 24, this.field.w - 24) : bubble(ctx, goal, 410, 760, 24)); // unter den Zeilen, damit nichts verdeckt wird
    if (this.invite) this.drawInvite(ctx);
    super.draw(ctx);
    this.unlock.draw(ctx, this.time, this.field);
    this.party?.draw(ctx);
  }
}

/**
 * Profil: Rang, Tage in Folge und das Album mit allen Abzeichen.
 * Liegt der Ball auf einem Abzeichen, steht unten, wie man es bekommt (und wird vorgelesen).
 */
export class ProfileScene extends ButtonScene {
  hideNote = true; // unten steht eine eigene Infozeile
  plain = true; // viele kleine Teile: einfarbiger Grund ohne Logo

  layout() {
    const { w } = this.field;
    const colors = this.app.palette();
    this.buttons = [new DwellButton({
      x: 90, y: 920, r: 54, icon: icons.back, onActivate: this.act(() => this.app.menu()),
    })];
    if (this.app.config.profiles.length > 1) {
      this.buttons.push(new DwellButton({
        x: w - 90, y: 920, r: 54, color: colors[3], icon: icons.people,
        onActivate: this.act(() => this.app.playerPick()),
      }));
    }
    this.buttons.push(new DwellButton({
      x: w - 70, y: 74, r: 42, color: colors[1], icon: icons.trophy,
      onActivate: this.act(() => this.app.leaderboard()),
    }));
    this.buttons.push(new DwellButton({
      x: 70, y: 74, r: 42, color: colors[0], icon: icons.chest,
      onActivate: this.act(() => this.app.collection()),
    }));
    // Statistik: Trainingstage, Runden, Wechsel und mehr in großen Zahlen
    this.buttons.push(new DwellButton({
      x: w - 70, y: 190, r: 42, color: colors[1], icon: barsIcon,
      onActivate: this.act(() => this.app.stats()),
    }));
    // Umschalter: alle Abzeichen oder nur die eigenen (neueste zuerst)
    const p = this.app.profile;
    const mine = BADGES.filter((b) => p.badges[b.id]).sort((a, b) => String(p.badges[b.id]).localeCompare(String(p.badges[a.id])));
    if (!mine.length) this.mine = false;
    if (mine.length) {
      this.buttons.push(new DwellButton({
        x: 70, y: 190, r: 42, color: this.mine ? '#fff' : colors[2], icon: icons.medal,
        label: this.mine ? 'Alle' : 'Meine',
        onActivate: this.act(() => { this.mine = !this.mine; this.page = 0; this.chosen = null; this.layout(); }),
      }));
    }
    const list = this.mine ? mine : BADGES;
    // Album in Seiten: drei Reihen großer Abzeichen, mit den Pfeilen links und rechts wird geblättert
    const cols = w > 1300 ? 8 : 5, rows = 3;
    const cell = (w - 300) / cols;
    this.badgeR = Math.min(56, cell * 0.36);
    this.per = cols * rows;
    this.pages = Math.max(1, Math.ceil(list.length / this.per));
    this.page = Math.min(this.page ?? 0, this.pages - 1);
    this.spots = list.slice(this.page * this.per, (this.page + 1) * this.per).map((badge, i) => ({
      badge,
      x: w / 2 + ((i % cols) - (cols - 1) / 2) * cell,
      y: 330 + Math.floor(i / cols) * 168,
    }));
    const turn = (d) => this.act(() => { this.page = (this.page + d + this.pages) % this.pages; this.chosen = null; this.layout(); });
    if (this.pages > 1) this.buttons.push(new DwellButton({ x: 70, y: 500, r: 46, icon: icons.back, onActivate: turn(-1) }));
    if (this.pages > 1) this.buttons.push(new DwellButton({ x: w - 70, y: 500, r: 46, icon: (ctx, r) => { ctx.scale(-1, 1); icons.back(ctx, r); }, onActivate: turn(1) }));
    this.chosen ??= null;
  }

  update(dt, ball) {
    super.update(dt, ball);
    if (!ball.visible) return;
    const hit = this.spots.find((s) => Math.hypot(ball.x - s.x, ball.y - s.y) < this.badgeR + 12);
    if (hit && hit !== this.chosen) {
      this.chosen = hit;
      this.app.sound.blip();
      const has = !!this.app.profile.badges[hit.badge.id];
      this.app.voice.say(`${hit.badge.name}. ${has ? 'Geschafft! ' : ''}${hit.badge.desc}`);
    }
  }

  onClick(x, y) {
    super.onClick(x, y);
    const hit = this.spots.find((s) => Math.hypot(x - s.x, y - s.y) < this.badgeR + 12);
    if (hit) this.chosen = hit;
  }

  draw(ctx) {
    const { w } = this.field;
    const c = this.app.palette();
    const p = this.app.profile;
    title(ctx, p.name, w / 2, 74, 62, c[1]);
    drawRank(ctx, p, w / 2 - 300, 138, 600, c);
    const earned = BADGES.filter((b) => p.badges[b.id]).length;
    const fastest = p.stats.topSpeed ? ` · schnellster Ball ${p.stats.topSpeed.toFixed(1).replace('.', ',')} km/h` : '';
    text(ctx, `${earned} von ${BADGES.length} Abzeichen${p.days.streak >= 2 ? ` · ${p.days.streak} Tage in Folge` : ''}${fastest}`, w / 2, 192, 20, 'rgba(255,255,255,0.7)', 'center', 0, 400);
    // Stärken: je Schwerpunkt der Anteil der geholten Sterne (beste Runde je Übung)
    const cats = this.app.categories;
    const bw = Math.min(150, (w - 200) / cats.length - 20);
    cats.forEach((cat, i) => {
      const x = w / 2 + (i - (cats.length - 1) / 2) * (bw + 24) - bw / 2;
      const got = cat.games.reduce((n, g) => n + (p.stats.best[g.id] || 0), 0), all = cat.games.length * 3;
      text(ctx, cat.name, x + bw / 2, 220, 20, '#fff', 'center', 0, 500);
      ctx.lineCap = 'round';
      ctx.lineWidth = 9;
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.moveTo(x, 244); ctx.lineTo(x + bw, 244); ctx.stroke();
      if (got) {
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(x, 244); ctx.lineTo(x + Math.max(2, bw * (got / all)), 244); ctx.stroke();
      }
    });

    // Abzeichen: geholte als volle blaue Aufnäher, offene als weißer Ring – beide gut zu erkennen
    const R = this.badgeR;
    this.spots.forEach(({ badge, x, y }) => {
      const has = !!p.badges[badge.id];
      const picked = this.chosen?.badge === badge;
      const r = picked ? R * 1.1 : R;
      // Gibt es ein Bild zum Abzeichen (assets/abzeichen), wird es gezeigt – geholt farbig, offen grau
      const img = badgeArt(badge.id, has);
      if (img) {
        const s = r * 2.5;
        pauseLight(() => ctx.drawImage(img, x - s / 2, y - s / 2, s, s));
      } else {
        pauseLight(() => {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          if (has) { ctx.fillStyle = 'hsl(222 85% 40%)'; ctx.fill(); }
          ctx.lineWidth = has ? 5 : 3;
          ctx.strokeStyle = this.app.config.inverted && !has ? 'hsl(222 80% 16%)' : '#ffffff';
          ctx.stroke();
          if (has) text(ctx, badge.sym, x, y + 2, R * (badge.sym.length > 3 ? 0.44 : badge.sym.length > 2 ? 0.54 : 0.74), '#fff', 'center', 0, 600);
        });
        if (!has) text(ctx, badge.sym, x, y + 2, R * (badge.sym.length > 3 ? 0.44 : badge.sym.length > 2 ? 0.54 : 0.74), '#fff', 'center', 0, 600);
      }
      if (picked) {
        ctx.beginPath();
        ctx.arc(x, y, r + 10, 0, Math.PI * 2);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
      }
      text(ctx, badge.name, x, y + R + 30, badge.name.length > 13 ? 17 : badge.name.length > 10 ? 19 : 22, '#fff', 'center', 0, has ? 600 : 500);
      // eigene Ansicht: wann es geholt wurde
      if (this.mine && typeof p.badges[badge.id] === 'string') text(ctx, niceDay(p.badges[badge.id]), x, y + R + 52, 15, 'rgba(255,255,255,0.65)', 'center', 0, 400);
    });
    const heading = this.mine ? `Meine Abzeichen: ${earned}` : '';
    if (this.pages > 1 || this.mine) caption(ctx, [heading, this.pages > 1 ? `Seite ${this.page + 1} von ${this.pages}` : ''].filter(Boolean).join(' · '), w / 2, 822, 22, '#fff', 'center');

    // Erklärung zum gewählten Abzeichen
    const x0 = 165, x1 = w - (this.app.config.profiles.length > 1 ? 165 : 30);
    ctx.beginPath();
    ctx.roundRect(x0, 848, x1 - x0, 132, 22);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    const mid = (x0 + x1) / 2;
    if (!this.chosen) {
      ctx.globalAlpha = this.pulse();
      text(ctx, 'Lege den Ball auf ein Abzeichen:', mid, 895, 26, '#fff', 'center', 0, 500);
      text(ctx, 'Dann steht hier, wie du es bekommst.', mid, 934, 23, 'rgba(255,255,255,0.75)', 'center', 0, 400);
      ctx.globalAlpha = 1;
    } else {
      const { badge } = this.chosen;
      const has = p.badges[badge.id];
      const progress = badgeProgress(badge, p, this.app.categories);
      text(ctx, has ? `${badge.name} – geschafft!` : badge.name, mid, 878, 28, has ? tone(c[1], 80) : '#fff', 'center', 0, 600);
      wrapText(ctx, badge.desc, mid, 916, x1 - x0 - 50, 23, 28);
      if (!has && progress) {
        // Fortschrittsbalken
        const barW = Math.min(260, x1 - x0 - 200), bx = mid - barW / 2, by = 964;
        ctx.lineCap = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + barW, by); ctx.stroke();
        ctx.strokeStyle = tone(c[1], 68);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.max(1, barW * (progress[0] / progress[1])), by); ctx.stroke();
        text(ctx, `${progress[0]} von ${progress[1]}`, bx + barW + 14, by + 1, 18, 'rgba(255,255,255,0.8)', 'left', 0, 500);
      }
    }
    super.draw(ctx);
  }
}

/** Tag als kurzes Datum ("2026-12-03" -> "3.12.2026", auf Englisch "3 Dec 2026"). */
function niceDay(key) {
  const d = new Date(`${key}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return document.documentElement.lang === 'en' ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

/** Text mit Zeilenumbruch, mittig; höchstens zwei Zeilen. */
function wrapText(ctx, str, x, y, maxWidth, size, lineHeight) {
  ctx.font = `400 ${size}px "Fredoka", system-ui, sans-serif`;
  const lines = [''];
  for (const word of tr(str).split(' ')) {
    const trial = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = trial;
  }
  const shown = lines.slice(0, 2);
  const top = shown.length > 1 ? y - lineHeight / 2 + 6 : y;
  shown.forEach((line, i) => text(ctx, line, x, top + i * lineHeight, size, 'rgba(255,255,255,0.85)', 'center', 0, 400));
}

/** "Wer spielt?" – Auswahl des aktiven Spielers. */
export { LeaderboardScene } from './leaderboard.js';

export class PlayerPickScene extends ButtonScene {
  backdrop = true; // Bild der Vereinsanlage, wie im Menü
  layout() {
    const { app } = this;
    const colors = app.palette();
    this.buttons = grid(app.config.profiles.slice(0, 8), this.field.w, (p, x, y, r, i) => new DwellButton({
      x, y: y - 20, r, color: p.id === app.config.current ? '#fff' : colors[i % colors.length],
      icon: jersey(p), label: `${weekLeader(app.config.profiles, app.today()) === p ? '♛ ' : ''}${p.name}`, sub: rankOf(p.xp).name,
      onActivate: this.act(() => app.setPlayer(p.id)),
    }));
    this.buttons.push(new DwellButton({
      x: 100, y: 910, r: 58, icon: icons.back, onActivate: this.act(() => app.menu()),
    }));
  }
  draw(ctx) {
    title(ctx, 'Wer spielt?', this.field.w / 2, 130, 86, this.app.palette()[1]);
    super.draw(ctx);
  }
}

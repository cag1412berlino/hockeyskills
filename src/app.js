// Die App als Ganzes: Wechsel zwischen den Bildschirmen, Abrechnung der Runden,
// Training und Duell. Die Bildschirme rufen nur diese Funktionen auf und kennen einander nicht.
import { track } from './track.js';
import { config, saveConfig, paletteFor, currentProfile } from './config.js';
import { MenuScene, CategoryScene, PairScene, LevelScene, PlayScene, ResultScene, ProfileScene, PlayerPickScene, LeaderboardScene, bestLabel } from './scenes.js';
import { SessionSetupScene, IntermissionScene, SessionResultScene, DuelSetupScene, DuelResultScene, makeFinale, duelTotals } from './session.js';
import { games, categories, allCategories, allGames, SESSIONS, sessionPlan } from './games/index.js';
import { rankOf, recordRound, recordFree, recordEvent, dailyGame, dateString, addGameBadges, awardBadges } from './profile.js';
import { CollectionScene } from './collection.js';
import { TrickMenuScene } from './trickmenu.js';
import { CareerScene, careerRecord } from './career.js';
import { topicGame } from './games/tricks.js';
import { setMascotHat, theme, randomMotif } from './ui.js';
import { randomTheme, worldPalette, bright } from './themes.js';
import { IdleScene } from './idle.js';
import { StatsScene } from './stats.js';
import { TrainingRun, TrainingBreakScene, TrainingPauseScene, TrainingEndScene } from './trainer.js';

// Skin Blau-Weiss: Schwerpunkte in verschiedenen Blautönen, die Tricks in Weiß
const CLUB_ACCENTS = { treffen: 212, fuehren: 196, wechsel: 230, stoppen: 186, bande: 220, zuzweit: 204, tricks: null };

/** Drei zufällige, verschiedene Einträge einer Liste. */
function pick3(list) {
  const pool = [...list];
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

/**
 * Baut die App. engine, sound, voice und music sind die laufenden Bausteine;
 * onPlayerChange wird aufgerufen, wenn im Spiel der aktive Spieler gewechselt wurde.
 */
export function createApp({ engine, sound, voice, music, onPlayerChange = () => {} }) {
  addGameBadges(allCategories); // je Übung ein Abzeichen für den ersten Stern
  const app = {
    engine, config, sound, voice, music, games, categories,
    /** Für das Menü: alle Schwerpunkte, auch „Über Bande“ („Zu zweit“ hat einen eigenen Knopf). */
    menuCategories: allCategories.filter((c) => c.id !== 'zuzweit'), allGames,
    logo: null,    // Vereinslogo, sobald geladen
    session: null, // laufendes Training oder Duell
    freePlay: false, // freies Spiel: ohne Punkte, Herzen und Zeit (Schalter in der Stufenwahl)
    get profile() { return currentProfile(); },
    save: saveConfig,
    /** Übungsmodus (Maus, Test-Ball, simulierte Kamera): Es wird nichts gewertet. main.js legt das fest. */
    practice: () => false,
    palette: () => paletteFor(),
    /** Die bunten Spielfarben der gerade gezeigten Themenwelt. */
    worldPalette: () => worldPalette(engine.theme, theme.figures),
    /** Farbe des Schwerpunkts, zu dem eine Übung (oder der Schwerpunkt selbst) gehört; sonst null. */
    accentOf: (x) => {
      // auch für Abwandlungen einer Übung (z. B. Tricks-Dauertraining), die dieselbe id tragen
      const cat = allCategories.find((c) => c === x || c.games.some((g) => g === x || g.id === x?.id));
      if (!cat) return null;
      // Skin Blau-Weiss: jeder Schwerpunkt in einem eigenen Blau (oder Weiß)
      if (config.skin === 'club') return CLUB_ACCENTS[cat.id] == null ? 'hsl(212 45% 90%)' : `hsl(${CLUB_ACCENTS[cat.id]} 95% 66%)`;
      return bright(cat.hue);
    },
    today: () => dateString(),
    daily: () => dailyGame(games),

    /** Wechselt den Bildschirm. Im Menü gilt die gewählte Themenwelt, bei "auto" der Weltraum. */
    show(scene) {
      // Skin Blau-Weiss: immer die Vereinswelt. Sonst: Bei fester Themenwelt gilt sie überall;
      // bei "auto" bleibt im Menü die Welt der letzten Runde stehen.
      if (config.skin === 'club') engine.theme = 'club';
      else if (config.theme !== 'auto') engine.theme = config.theme;
      engine.trailStyle = Math.min(2, Math.floor(rankOf(app.profile.xp).index / 2));
      app.applyGear();
      engine.bloomTo(0.35);
      engine.setScene(scene);
    },
    /**
     * Abzeichen nachtragen, die schon verdient sind, aber nie geprüft wurden (z. B. neu dazugekommene
     * Abzeichen für Runden, die vor ihrer Einführung gespielt wurden). Sonst kämen sie erst nach der nächsten Runde.
     */
    catchUpBadges: () => {
      const p = app.profile;
      if (!p?.badges || !p.stats) return;
      const fresh = awardBadges(p, categories);
      if (!fresh.length) return;
      saveConfig();
      for (const b of fresh) track('badge_earned', { badge_id: b.id, badge_name: b.name });
    },
    menu: () => {
      app.catchUpBadges();
      app.session = null;
      music.stop();
      app.show(new MenuScene(app));
    },
    /** Leerlauf: Vereinslogo und nächstes Spiel, bis wieder ein Ball rollt. */
    idle: () => app.show(new IdleScene(app)),
    category: (cat) => (cat.id === 'zuzweit' ? app.pair() : cat.games.length > 1 ? app.show(new CategoryScene(app, cat)) : app.levels(cat.games[0])),
    /** Zu zweit: Spiele miteinander, Duell, Mitspieler und Kinderseite. */
    pair: () => app.show(new PairScene(app)),
    /** Name des Mitspielers bei „Zu zweit“ (ein anderer Spieler auf diesem Gerät oder „Gast“). */
    partnerName: () => config.profiles.find((p) => p.id === config.pairPartner && p !== app.profile)?.name ?? 'Gast',
    levelsFor: (opts) => app.show(new LevelScene(app, opts)),
    levels: (game) => {
      // Beim Tricktrainer kommt erst die Wahl: Runde auf Zeit oder ein Thema
      if (game.id === 'tricks') return app.show(new TrickMenuScene(app, game));
      app.trickLevels(game);
    },
    /** Stufenwahl für eine Übung (beim Tricktrainer für die Runde auf Zeit). */
    trickLevels: (game) => {
      const cat = allCategories.find((c) => c.games.includes(game));
      app.levelsFor({
        title: game.name,
        color: app.accentOf(game),
        sub: (level) => (app.freePlay ? '' : bestLabel(app, game, level)),
        free: true,
        onPick: (level) => app.play(game, level, app.freePlay ? { free: true, back: () => app.trickLevels(game) } : {}),
        onBack: () => (game.id === 'tricks' ? app.levels(game) : cat.games.length > 1 ? app.category(cat) : app.menu()),
      });
    },
    /** Dauertraining der Tricks zu einem Thema: erst die Stufe (wie genau und wie schnell), dann los. */
    trickTopic: (topicId) => {
      const game = topicGame(topicId);
      const tricks = games.find((g) => g.id === 'tricks');
      app.levelsFor({
        title: game.name,
        color: app.accentOf(tricks),
        sub: (level) => (app.freePlay ? '' : bestLabel(app, game, level)),
        free: true,
        onPick: (level) => app.play(game, level, app.freePlay ? { free: true, back: () => app.trickTopic(topicId) } : {}),
        onBack: () => app.levels(tricks),
      });
    },
    /**
     * Startet eine Übung. Erst wird die Themenwelt gewählt (bei "auto" zufällig), dann der
     * Spielbildschirm gebaut, damit er gleich die Farben und Wesen dieser Welt bekommt.
     */
    playScene: (make) => {
      // „Zufall“: jede Runde ein anderes Motiv für die Spielfiguren
      if (config.figures === 'random') theme.figures = randomMotif(theme.figures);
      if (config.skin === 'club') engine.theme = 'club';
      else if (config.theme === 'auto') engine.theme = randomTheme();
      engine.setScene(make());
    },
    play: (game, level, opts = {}) => app.playScene(() => new PlayScene(app, game, level, null, opts)),
    result: (r) => {
      if (r.record) sound.win(); else sound.end();
      app.show(new ResultScene(app, r));
    },
    /**
     * Verbucht eine gespielte Runde auf ein Profil (null = Gast, dann wird nichts verbucht).
     * Liefert, was es dafür gab: Punkte, Rangaufstieg, neue Abzeichen.
     */
    record: (r, profile) => {
      if (!profile) return { xp: 0, badges: [] };
      const round = {
        gameId: r.game.id, level: r.level, score: r.score, stars: r.stars, maxMult: r.maxMult,
        lives: r.lives, livesLeft: r.livesLeft, topSpeed: r.topSpeed, hits: r.hits, touches: r.touches, seconds: r.seconds,
        daily: r.game === app.daily(), counts: !r.game.finale,
      };
      // Übungsmodus: Abzeichen gibt es zum Ausprobieren auf einer Kopie des Profils – nichts wird gespeichert
      if (app.practice()) return { ...recordRound(app.practiceProfile(profile), round, categories), practice: true };
      app.endPractice();
      const rewards = recordRound(profile, round, categories);
      // Zu zweit: bestes Paar je Übung (Namen bleiben auf diesem Gerät)
      if (r.game.pair) {
        config.pairBest ??= {};
        const best = config.pairBest[r.game.id];
        if (!best || r.score > best.score) config.pairBest[r.game.id] = { names: `${profile.name} & ${app.partnerName()}`, score: Math.round(r.score), day: dateString() };
      }
      saveConfig();
      track('game_result', { game_id: r.game.id, level: r.level, stars: r.stars, score: Math.round(r.score) });
      for (const b of rewards.badges ?? []) track('badge_earned', { badge_id: b.id, badge_name: b.name });
      if (rewards.rankUp) track('rank_up', { rank: rankOf(profile.xp).name });
      return rewards;
    },

    /** Freies Spiel beendet: Trainingstag und Minuten fürs Kind (keine Runde, keine Punkte). */
    recordFree: (seconds, touches) => {
      if (app.practice() || !app.profile) return [];
      const badges = recordFree(app.profile, seconds, touches, categories);
      saveConfig();
      for (const b of badges) track('badge_earned', { badge_id: b.id, badge_name: b.name });
      return badges;
    },

    /**
     * Übungsmodus: eine Kopie des Spielers, auf die Runden verbucht werden. So gibt es Abzeichen und
     * die Explosion auch beim Ausprobieren, aber nichts davon bleibt: Die Kopie wird nie gespeichert
     * und verschwindet, sobald der Übungsmodus endet (oder die Seite neu lädt).
     */
    practiceCopy: null,
    practiceProfile: (profile) => {
      if (app.practiceCopy?.id !== profile.id) app.practiceCopy = JSON.parse(JSON.stringify(profile));
      return app.practiceCopy;
    },
    endPractice: () => { app.practiceCopy = null; },

    // ----- Profil -----
    profileScene: () => { app.catchUpBadges(); app.show(new ProfileScene(app)); },
    stats: () => app.show(new StatsScene(app)),
    playerPick: () => app.show(new PlayerPickScene(app)),
    leaderboard: () => app.show(new LeaderboardScene(app)),
    collection: () => app.show(new CollectionScene(app)),
    career: () => app.show(new CareerScene(app)),
    /** Karriere: Runde an Station i verbuchen (nicht im Übungsmodus). */
    careerRecord: (i, stars) => (app.practice() ? null : careerRecord(app.profile, categories, i, stars)),
    /** Legt an, was der aktuelle Spieler aus seiner Sammlung gewählt hat (Ballschweif, Mütze des Trainers). */
    applyGear() {
      const gear = app.profile.gear ?? {};
      engine.trailLook = gear.trail ? gear.trail.replace('trail_', '') : null;
      setMascotHat(gear.hat ?? null);
    },
    setPlayer: (id) => {
      config.current = id;
      saveConfig();
      onPlayerChange();
      app.menu();
    },

    // ----- Training: mehrere Übungen hintereinander, zum Schluss ein Finale -----
    sessionDef: (kind) => (kind === 'custom' ? { name: 'Eigenes', seconds: config.custom.seconds } : SESSIONS[kind]),
    sessionGames: (kind) => (kind === 'custom'
      ? config.custom.ids.map((id) => games.find((g) => g.id === id)).filter(Boolean)
      : sessionPlan(kind)),
    sessionSetup: () => app.show(new SessionSetupScene(app)),
    startSession: (kind, level) => {
      const list = app.sessionGames(kind);
      const plan = list.map((game) => ({ game }));
      plan.push({ game: makeFinale(pick3(list)) });
      app.freshRound?.();
      app.session = { kind, level, plan, i: 0, results: [], seconds: app.sessionDef(kind).seconds, names: [] };
      track('training_start', { kind, level, games: plan.length });
      app.show(new IntermissionScene(app, app.session));
    },

    // ----- Trainingsplan (hockeyakademie.com/training): vorher eingestellt, läuft dann von selbst -----
    trainingStart: (plan) => {
      const players = plan.players.map((id) => config.profiles.find((p) => p.id === id)).filter(Boolean);
      app.training = new TrainingRun(plan, allGames, players.length ? players : [app.profile]);
      app.training.started = Date.now();
      app.freshRound?.();
      track('training_start', { kind: 'trainer', level: plan.level, games: plan.ids.length });
      app.trainingNext();
    },
    /** Nächste Runde ansagen – oder Schluss, wenn die Zeit um ist. */
    trainingNext: (last = null) => {
      const run = app.training;
      const turn = run?.next();
      if (!turn) return app.trainingEnd();
      run.turn = turn;
      app.show(new TrainingBreakScene(app, run, turn, last));
    },
    trainingPlay: () => {
      const run = app.training, turn = run?.turn;
      if (!turn) return app.menu();
      const many = run.players.length > 1;
      app.playScene(() => new PlayScene(app, turn.game, turn.level, {
        kind: 'trainer',
        seconds: run.plan.seconds,
        label: `${many ? `${turn.player?.name ?? 'Gast'} · ` : ''}Runde ${turn.i + 1} von ${run.total}`,
        onFinish: (score, stars) => {
          const last = { who: turn.who, player: turn.player, game: turn.game, level: turn.level, score, stars, seconds: run.plan.seconds };
          run.add(last);
          sound.end();
          saveConfig();
          app.trainingNext(last);
        },
        // „X“ in der Runde hält nur an – beendet wird erst in der Pause (lange halten)
        onExit: () => app.trainingPause(),
      }, { player: turn.game.pair ? null : turn.player }));
    },
    trainingPause: () => app.show(new TrainingPauseScene(app)),
    trainingResume: () => {
      const run = app.training;
      if (!run?.turn) return app.menu();
      app.show(new TrainingBreakScene(app, run, run.turn, null)); // dieselbe Runde nochmal von vorn
    },
    trainingEnd: () => {
      const run = app.training;
      if (!run) return app.menu();
      run.done = true;
      track('training_end', { kind: 'trainer', level: run.plan.level, score: run.results.reduce((s, r) => s + Math.round(r.score), 0) });
      app.show(new TrainingEndScene(app, run));
    },

    // ----- Duell: zwei Spieler, drei Übungen, jeder spielt jede -----
    duelSetup: () => app.show(new DuelSetupScene(app)),
    /** Duell. picks: dieselben Übungen wie zuvor (Revanche); swap: der Gegner fängt an. */
    startDuel: (level, opponent, picks = null, swap = false) => {
      const last = picks && app.session?.kind === 'duel' ? app.session.players : null;
      const players = last ? (swap ? [last[1], last[0]] : [...last]) : [app.profile, opponent];
      // je eine Übung aus drei verschiedenen Schwerpunkten
      picks ??= pick3(categories).map((c) => c.games[Math.floor(Math.random() * c.games.length)]);
      app.freshRound?.();
      app.session = {
        kind: 'duel', level, i: 0, results: [], seconds: 40, players, picks,
        names: players.map((p) => (p ? p.name : 'Gast')),
        plan: picks.flatMap((game) => [{ game, who: 0 }, { game, who: 1 }]),
      };
      track('duel_start', { level });
      app.show(new IntermissionScene(app, app.session));
    },

    playExercise: () => {
      const s = app.session;
      const { game, who } = s.plan[s.i];
      const duel = s.kind === 'duel';
      app.playScene(() => new PlayScene(app, game, s.level, {
        kind: s.kind, // für die Statistik: Training oder Duell
        seconds: s.seconds,
        label: duel ? `${s.names[who]} · Runde ${Math.floor(s.i / 2) + 1} von 3` : `Übung ${s.i + 1} von ${s.plan.length}`,
        onFinish: (score, stars, rewards) => {
          s.results.push({ game, who, score, stars, rewards });
          s.i++;
          if (s.i < s.plan.length) {
            sound.end();
            app.show(new IntermissionScene(app, s));
            return;
          }
          sound.win();
          if (duel) {
            const totals = duelTotals(s);
            const winner = totals[0] === totals[1] ? null : s.players[totals[0] > totals[1] ? 0 : 1];
            if (winner && !app.practice()) recordEvent(winner, 'duel', categories);
            saveConfig();
            app.show(new DuelResultScene(app, s));
            return;
          }
          const total = s.results.reduce((sum, r) => sum + r.score, 0);
          const key = `session:${s.kind}:${s.level}:${config.speed}`;
          const best = app.profile.highscores[key] || 0;
          const counts = !app.practice();
          if (counts && total > best) app.profile.highscores[key] = total;
          const badges = recordEvent(counts ? app.profile : app.practiceProfile(app.profile), s.kind, categories);
          saveConfig();
          track('training_end', { kind: s.kind, level: s.level, score: total });
          app.show(new SessionResultScene(app, s, Math.max(best, total), counts && total > best, badges));
        },
      }, duel ? { player: s.players[who] } : {}));
    },
  };
  return app;
}

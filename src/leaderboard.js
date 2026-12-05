// Bestenliste: Ranglisten aller Spieler auf diesem Gerät (Woche, Spiele, Punkte, Rekorde),
// wahlweise nur die eigene Altersklasse.
import { DwellButton, icons, text, title, bubble } from './ui.js';
import { coachFigure } from './coachfigure.js';

const easeOut = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
import { pauseLight } from './colorguard.js';
import { ButtonScene, initial } from './scenebase.js';
import { rankOf, weekStats, weekStart, ageOf, ageClass } from './profile.js';
import { friendCache, refreshFriends } from './cloud.js';

const BOARDS = [
  { id: 'week', label: 'Woche', icon: 'calendar', sub: 'Meiste Spiele in dieser Woche – jeden Montag geht es von vorn los' },
  { id: 'rounds', label: 'Spiele', icon: 'stick', sub: 'Meiste Spiele insgesamt' },
  { id: 'points', label: 'Punkte', icon: 'trophy', sub: 'Meiste Punkte insgesamt' },
  { id: 'records', label: 'Rekorde', icon: 'medal', sub: 'Wer hält den Rekord in welcher Übung?' },
];

/**
 * Ranglisten aller Spieler auf diesem Gerät: meiste Spiele in dieser Woche (beginnt jeden Montag neu),
 * meiste Spiele insgesamt, meiste Punkte und die Rekordhalter je Übung.
 */
export class LeaderboardScene extends ButtonScene {
  hideNote = true; // unten steht eine eigene Infozeile
  plain = true;

  /**
   * Freunde, die ihren Link geteilt haben, als Zeilen wie Spieler: Name (selbst eingetragen, nur auf
   * diesem Gerät), Punkte, Spiele, Sterne, Abzeichen, Rekorde und die laufende Woche – kein Verlauf.
   */
  loadFriends() {
    const me = this.app.profile;
    this.friends = (me.friends ?? []).flatMap((id) => {
      const v = friendCache(id)?.view;
      if (!v) return [];
      return [{
        id: `freund:${id}`, friend: true, name: me.friendNames?.[id] || 'Freund',
        xp: v.xp, stats: { rounds: v.rounds, stars: v.stars }, badges: Object.fromEntries(v.badges.map((b) => [b, 1])),
        highscores: v.highscores, week: v.week, birthYear: null, history: [],
      }];
    });
  }

  layout() {
    if (!this.friends) {
      this.loadFriends();
      // frischer Stand vom Server; die Liste zeigt bis dahin den zuletzt geholten
      refreshFriends(this.app.profile).then((changed) => { if (changed) this.loadFriends(); }).catch(() => {});
    }
    const { w } = this.field;
    const colors = this.app.palette();
    this.view ??= 'week';
    const step = Math.min(170, (w - 260) / (BOARDS.length - 1));
    this.buttons = [
      new DwellButton({ x: 80, y: 860, r: 50, icon: icons.back, onActivate: this.act(() => this.app.profileScene()) }),
      ...BOARDS.map((board, i) => new DwellButton({
        x: w - 90 - (BOARDS.length - 1 - i) * step, y: 846, r: 44,
        color: board.id === this.view ? '#fff' : colors[i % 4], icon: icons[board.icon], label: board.label,
        onActivate: this.act(() => { this.view = board.id; this.layout(); }),
      })),
    ];
    // Fair bleiben: nur die eigene Altersklasse zeigen (wenn ein Alter eingetragen ist)
    const mine = ageClass(ageOf(this.app.profile));
    if (mine) {
      this.buttons.push(new DwellButton({
        x: w - 80, y: 70, r: 38, color: this.own ? '#fff' : colors[2], icon: this.own ? initial(mine.replace('Erwachsene', 'E')) : icons.people,
        label: this.own ? mine : 'Alle',
        onActivate: this.act(() => { this.own = !this.own; this.layout(); }),
      }));
    } else {
      this.own = false;
    }
  }

  /** Die Spieler, die in der Liste stehen: alle oder nur die Altersklasse des aktuellen Spielers. */
  players() {
    const all = [...this.app.config.profiles, ...(this.friends ?? [])];
    if (!this.own) return all;
    const mine = ageClass(ageOf(this.app.profile));
    return all.filter((p) => ageClass(ageOf(p)) === mine);
  }

  /** Zeilen der gewählten Rangliste: sortiert, mit großer Zahl rechts und kleiner Zeile darunter. */
  rows() {
    const { app } = this;
    const today = app.today();
    const tag = (p) => { if (p.friend) return 'Freund · '; const k = ageClass(ageOf(p)); return k ? `${k} · ` : ''; };
    const all = this.players().map((p) => {
      // Freunde: die Woche rechnet ihr Server aus (kein Verlauf), aber nur, wenn es dieselbe Woche ist
      const week = p.friend ? (p.week?.from === weekStart(today) ? p.week : { rounds: 0, points: 0, stars: 0 }) : weekStats(p, today);
      if (this.view === 'week') {
        return { p, value: week.rounds, big: `${week.rounds}`, unit: week.rounds === 1 ? 'Spiel' : 'Spiele', small: `${tag(p)}${week.points.toLocaleString('de-DE')} Punkte · ${week.stars} Sterne in dieser Woche`, tie: week.points };
      }
      if (this.view === 'rounds') {
        return { p, value: p.stats.rounds, big: `${p.stats.rounds}`, unit: p.stats.rounds === 1 ? 'Spiel' : 'Spiele', small: `${tag(p)}${rankOf(p.xp).name} · ${p.stats.stars} Sterne`, tie: p.xp };
      }
      return { p, value: p.xp, big: p.xp.toLocaleString('de-DE'), unit: 'Punkte', small: `${tag(p)}${rankOf(p.xp).name} · ${p.stats.stars} Sterne · ${Object.keys(p.badges).length} Abzeichen`, tie: p.stats.rounds };
    });
    return all.sort((a, b) => b.value - a.value || b.tie - a.tie).slice(0, 6);
  }

  draw(ctx) {
    const { app } = this;
    const { w } = this.field;
    const c = app.palette();
    const me = app.profile;
    const board = BOARDS.find((b) => b.id === this.view);
    title(ctx, 'Bestenliste', w / 2, 80, 70, c[1]);
    text(ctx, this.own ? `${board.sub.split(' – ')[0]} · nur Altersklasse ${ageClass(ageOf(me))}` : board.sub, w / 2, 142, 26, '#fff', 'center', 0, 500);
    if (this.view !== 'records') {
      let place = 0, last = null;
      const rows = this.rows();
      rows.forEach((row, i) => {
        // gleiche Zahl = gleicher Platz
        if (row.value !== last) { place = i + 1; last = row.value; }
        // Zeilen gleiten nacheinander von rechts herein
        const k = easeOut((this.time - 0.15 - i * 0.09) / 0.45);
        if (k <= 0) return;
        ctx.save();
        ctx.globalAlpha *= k;
        ctx.translate((1 - k) * 320, 0);
        // große Zeilen: die eigene als voller blauer Streifen, die anderen mit weißem Rand
        const y = 232 + i * 96;
        const mine = row.p.id === me.id;
        const lead = place === 1 && row.value > 0;
        pauseLight(() => {
          ctx.beginPath();
          ctx.roundRect(70, y - 41, w - 140, 82, 22);
          if (mine) { ctx.fillStyle = 'hsl(222 85% 40%)'; ctx.fill(); }
          ctx.lineWidth = mine ? 5 : 2.5;
          ctx.strokeStyle = this.app.config.inverted && !mine ? 'hsl(222 80% 16%)' : '#ffffff';
          ctx.stroke();
          if (mine) {
            if (lead) { ctx.save(); ctx.translate(122, y + Math.sin(this.time * 3) * 4); ctx.rotate(Math.sin(this.time * 1.7) * 0.12); icons.crown(ctx, 40); ctx.restore(); } else text(ctx, String(place), 122, y + 2, 44, '#fff', 'center', 0, 600);
            text(ctx, row.p.name, 180, y - 12, 36, '#fff', 'left', 0, 600);
            text(ctx, row.small, 180, y + 22, 22, '#fff', 'left', 0, 500);
            text(ctx, row.big, w - 104, y - 8, 42, '#fff', 'right', 0, 600);
            text(ctx, row.unit, w - 104, y + 24, 22, '#fff', 'right', 0, 500);
          }
        });
        if (!mine) {
          if (lead) { ctx.save(); ctx.translate(122, y + Math.sin(this.time * 3) * 4); ctx.rotate(Math.sin(this.time * 1.7) * 0.12); icons.crown(ctx, 40); ctx.restore(); } else text(ctx, String(place), 122, y + 2, 44, '#fff', 'center', 0, 600);
          text(ctx, row.p.name, 180, y - 12, 36, '#fff', 'left', 0, 600);
          text(ctx, row.small, 180, y + 22, 22, '#fff', 'left', 0, 500);
          text(ctx, row.big, w - 104, y - 8, 42, '#fff', 'right', 0, 600);
          text(ctx, row.unit, w - 104, y + 24, 22, '#fff', 'right', 0, 500);
        }
        ctx.restore();
      });
      // Allein auf der Liste: Robin macht Lust auf mehr Mitspieler
      if (rows.length <= 1 && this.time > 0.8) {
        const say = rows.length ? 'Noch bist du allein! Leg unter „Wer spielt?“ deine Freunde an.' : 'Noch hat niemand gespielt – los geht’s!';
        if (!this.spoke) { coachFigure.react('zeigt', 2); this.spoke = true; }
        coachFigure.draw(ctx, 330, 1000, 420, { crop: 0.56 });
        bubble(ctx, say, 500, 660, 28);
      }
    } else {
      const rows = app.games.map((g) => {
        let best = null;
        for (const p of this.players()) {
          for (const [key, score] of Object.entries(p.highscores)) {
            if (key.startsWith(`${g.id}:`) && (!best || score > best.score)) best = { score, name: p.name, mine: p.id === me.id };
          }
        }
        return { g, best };
      });
      const half = Math.ceil(rows.length / 2), colW = (w - 120) / 2;
      rows.forEach(({ g, best }, i) => {
        const x = 60 + Math.floor(i / half) * (colW + 20), y = 196 + (i % half) * 66;
        const k = easeOut((this.time - 0.1 - (i % half) * 0.05) / 0.4);
        if (k <= 0) return;
        ctx.save();
        ctx.globalAlpha *= k;
        ctx.translate(0, (1 - k) * 30);
        ctx.beginPath();
        ctx.roundRect(x, y - 27, colW - 20, 54, 14);
        ctx.fillStyle = best?.mine ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)';
        ctx.fill();
        text(ctx, g.name, x + 18, y - 9, 23, '#fff', 'left', 0, 600);
        text(ctx, best ? best.name : 'noch niemand', x + 18, y + 14, 18, '#fff', 'left', 0, 500);
        if (best) text(ctx, Math.round(best.score).toLocaleString('de-DE'), x + colW - 38, y + 2, 26, '#fff', 'right', 0, 600);
        ctx.restore();
      });
    }
    super.draw(ctx);
  }
}


// Große Shows nach einer Runde, eine nach der anderen:
//
// Schatzkiste: Das Feld wird dunkel, die Kiste fällt herein und landet, wackelt immer wilder, von innen
// klopft es, Licht dringt durch den Spalt – dann fliegt der Deckel auf: Blitz, Druckwellen, Funken,
// Münzen und Sterne. Das Fundstück steigt drehend aus der Kiste und bleibt groß stehen, darüber ein
// Banner mit der Seltenheit (gewöhnlich, selten, episch, legendär), darunter Name und Serie.
// Bei der Diamant-Kiste kommt danach das zweite Fundstück aus der schon offenen Kiste.
//
// Abzeichen freigeschaltet – wie ein neues Level: Strahlen drehen sich, das Abzeichen schlägt groß ein
// und EXPLODIERT: weißer Blitz, Druckwellen, Funken und Sterne, das Bild wackelt, dazu Knall, Fanfare
// und Konfetti. Name und Beschreibung erscheinen.
import { text, title, star, Confetti } from './ui.js';
import { pauseLight } from './colorguard.js';
import { badgeArt } from './badgeart.js';
import { treasureArt, drawChest, CHEST_LOOK } from './treasureart.js';
import { RARITY, setItems, setOf } from './schaetze.js';

const PER = 3.4;       // Sekunden je Abzeichen
const IMPACT = 0.45;   // wann das Abzeichen einschlägt
const CHEST = 5.6;     // Sekunden für Kiste mit erstem Fundstück
const MORE = 3.6;      // Sekunden für jedes weitere Fundstück derselben Kiste
const BURST = 2.1;     // wann der Deckel auffliegt
const COLORS = ['#ffffff', '#2a63d4', '#9fc0ff', '#e3b54a', '#ffe08a'];
const RARITY_LOOK = [
  null,
  { label: 'NEU!', color: '#ffffff', ink: '#13245e' },
  { label: 'SELTEN!', color: '#c4cedd', ink: '#13245e' },
  { label: 'EPISCH!', color: '#b9a3ff', ink: '#2a1670' },
  { label: 'LEGENDÄR!', color: '#ffe7a6', ink: '#5a3a00' },
];

/** Die Einträge einer Show: zuerst die Kisten (je Fundstück einer), dann die Abzeichen. */
function entriesOf(badges, chests) {
  const out = [];
  for (const c of chests ?? []) {
    const items = c.items?.length ? c.items : [null];
    items.forEach((item, k) => out.push({ kind: 'chest', tier: c.tier, chestName: c.name, xp: c.xp, item, first: k === 0, len: k === 0 ? CHEST : MORE }));
  }
  for (const b of (badges ?? []).slice(0, 3)) out.push({ kind: 'badge', badge: b, len: PER });
  return out;
}

/** Was der Trainer zu einem Eintrag sagt (ohne Zahlen, aus fertigen Aufnahmen). */
export function entrySay(e) {
  if (e.kind === 'badge') return `Neues Abzeichen: ${e.badge.name}. ${e.badge.desc ?? ''}`;
  if (!e.item) return 'Schatzkiste geöffnet! Du hast schon alles gesammelt – dafür gibt es Extrapunkte!';
  const r = e.item.rarity;
  const head = r === 4 ? 'Wahnsinn, legendär!' : r === 3 ? 'Episch!' : r === 2 ? 'Selten!' : e.first ? 'Schatzkiste geöffnet!' : 'Noch etwas!';
  return `${head} ${e.item.name}.`;
}

export class UnlockShow {
  constructor(app, badges, delay = 0.6, chests = []) {
    this.app = app;
    this.badges = (badges ?? []).slice(0, 3);
    this.entries = entriesOf(badges, chests);
    // wann jeder Eintrag beginnt (Szenenzeit); cue() setzt es passend zur Ansage
    let t = delay;
    this.cues = this.entries.map((e) => { const at = t; t += e.len; return at; });
    this.lens = this.entries.map((e) => e.len);
    this.shown = -1;
    this.boomed = -1;
    this.events = new Set();
    this.sparks = [];
  }

  /** Die Show wartet, bis die Ansage sie mit cue() startet. */
  wait() { this.cues = this.cues.map(() => Infinity); }

  /** Eintrag i jetzt zeigen (time = Szenenzeit). */
  cue(i, time) { if (i < this.cues.length) { this.cues[i] = time; this.lens[i] = Infinity; } }

  /** Eintrag i darf gehen: Die Ansage ist fertig (mindestens seine Länge, dann kurz ausblenden). */
  release(i, time) { if (i < this.lens.length) this.lens[i] = Math.max(this.entries[i].len, time - this.cues[i] + 0.35); }

  /** Dauer je Abzeichen in Sekunden. */
  static get PER() { return PER; }

  /** Wie lange Eintrag i mindestens steht. */
  per(i) { return this.entries[i]?.len ?? PER; }

  /** Ab wann (Sekunden nach dem Start) zu Eintrag i gesprochen wird: wenn das Fundstück oder Abzeichen da ist. */
  speakAt(i) { const e = this.entries[i]; return !e ? 0.5 : e.kind === 'badge' ? 0.5 : e.first ? BURST + 0.6 : 0.8; }

  /** Welcher Eintrag gerade läuft und seit wann – oder null. */
  current(time) {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const lt = time - this.cues[i];
      if (lt >= 0 && lt < this.lens[i]) return { i, lt, len: this.lens[i] };
    }
    return null;
  }

  /** Läuft die Show (zu Zeitpunkt time der Szene)? */
  active(time) { return !!this.current(time); }

  /** Funken, Sterne (und bei Kisten Münzen) vom Mittelpunkt aus. */
  explode(cx, cy, colors = COLORS, n = 90, up = 0) {
    this.sparks = Array.from({ length: n }, (_, k) => {
      const ang = (k / n) * Math.PI * 2 + Math.random() * 0.2;
      const speed = 500 + Math.random() * 1100;
      return {
        x: cx, y: cy, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - up,
        size: 8 + Math.random() * 18, kind: k % 4 === 0 ? 'star' : k % 4 === 1 && up ? 'coin' : 'dot', spin: (Math.random() - 0.5) * 10,
        color: colors[k % colors.length], life: 1.1 + Math.random() * 0.8,
      };
    });
  }

  /** Einmal-Ereignis (Ton) für Eintrag i. */
  once(i, key, fn) {
    const k = `${i}:${key}`;
    if (this.events.has(k)) return;
    this.events.add(k);
    fn();
  }

  drawSparks(ctx, since, a) {
    for (const p of this.sparks) {
      if (since <= 0 || since > p.life) continue;
      const k = 1 - since / p.life;
      const drag = (1 - Math.exp(-since * 2.4)) / 2.4; // werden langsamer
      const x = p.x + p.vx * drag, y = p.y + p.vy * drag + 420 * since * since;
      ctx.save();
      ctx.globalAlpha = a * Math.min(1, k * 1.6);
      if (p.kind === 'star') star(ctx, x, y, p.size * (0.6 + k * 0.6), p.color, since * p.spin);
      else if (p.kind === 'coin') {
        // Münze: dreht sich (wird schmal und wieder breit)
        ctx.translate(x, y);
        ctx.scale(Math.abs(Math.cos(since * p.spin)) * 0.9 + 0.1, 1);
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = '#e3b54a';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0b1233';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe7a6';
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.35 * (0.4 + k), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /** Drehende Strahlen um einen Punkt. */
  rays(ctx, cx, cy, time, scale, colors, n = 16) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.4);
    for (let k = 0; k < n; k++) {
      ctx.rotate((Math.PI * 2) / n);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-60 * scale, -900 * scale);
      ctx.lineTo(60 * scale, -900 * scale);
      ctx.closePath();
      ctx.fillStyle = colors[k % colors.length];
      ctx.fill();
    }
    ctx.restore();
  }

  /** Druckwellen: helle Ringe laufen nach außen. */
  rings(ctx, cx, cy, since, a, color = '#9fc0ff') {
    if (since <= 0 || since > 1.2) return;
    for (let r = 0; r < 3; r++) {
      const s = since - r * 0.12;
      if (s <= 0 || s > 0.9) continue;
      ctx.save();
      ctx.globalAlpha = a * (1 - s / 0.9);
      ctx.beginPath();
      ctx.arc(cx, cy, 120 + s * 1300, 0, Math.PI * 2);
      ctx.lineWidth = 34 * (1 - s / 0.9) + 4;
      ctx.strokeStyle = r === 1 ? color : '#ffffff';
      ctx.stroke();
      ctx.restore();
    }
  }

  flash(ctx, since, a, w, h, dur = 0.3, strength = 0.85) {
    if (since <= 0 || since >= dur) return;
    ctx.save();
    ctx.globalAlpha = strength * (1 - since / dur) * a;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-40, -40, w + 80, h + 80);
    ctx.restore();
  }

  /** Zeichnet die Show; liefert true, solange sie läuft. */
  draw(ctx, time, field) {
    const now = this.current(time);
    if (!now) return false;
    const { i, lt, len } = now;
    const e = this.entries[i];
    const { w, h } = field;
    if (this.shown !== i) {
      this.shown = i;
      this.sparks = [];
      this.party = null;
      if (e.kind === 'badge') { this.app.sound.unlock?.(); this.party = new Confetti(w, COLORS, 140); }
    }
    const fadeOut = Math.min(1, Math.max(0, (len - lt) / 0.35));
    const a = Math.min(Math.min(1, lt / 0.25), fadeOut);
    if (e.kind === 'chest') this.drawChestEntry(ctx, time, field, i, e, lt, a);
    else this.drawBadge(ctx, time, field, i, e.badge, lt, a);
    if (this.party) { this.party.update(1 / 60); this.party.draw(ctx); }
    return true;
  }

  drawBadge(ctx, time, field, i, b, lt, a) {
    const { w, h } = field;
    const cx = w / 2, cy = h * 0.42;
    if (this.boomed !== i && lt >= IMPACT) {
      this.boomed = i;
      this.app.sound.boom?.();
      this.explode(cx, cy);
    }
    const since = lt - IMPACT; // Zeit seit dem Einschlag (negativ = noch im Anflug)
    // Wackeln nach dem Einschlag
    const shake = since > 0 && since < 0.5 ? 22 * (1 - since / 0.5) : 0;
    ctx.save();
    if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    pauseLight(() => {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(3,7,20,0.86)';
      ctx.fillRect(-40, -40, w + 80, h + 80);
      this.rays(ctx, cx, cy, time, since > 0 ? 1 + Math.max(0, 0.6 - since) : 0.6, ['rgba(90,134,242,0.22)', 'rgba(255,255,255,0.10)']);
      ctx.restore();
      this.rings(ctx, cx, cy, since, a);
      this.drawSparks(ctx, since, a);
      // Einschlag: von riesig und gedreht auf normal, federt nach
      ctx.save();
      ctx.globalAlpha = a;
      const p = Math.min(1, lt / IMPACT);
      const ease = p < 1 ? 1 + (1 - p) * 2.2 : 1 + Math.sin(since * 14) * 0.08 * Math.exp(-since * 4);
      const size = 460 * ease;
      ctx.translate(cx, cy);
      ctx.rotate((1 - p) * -0.6);
      const img = badgeArt(b.id, true);
      if (img) ctx.drawImage(img, -size / 2, -size / 2, size, size);
      else {
        ctx.beginPath(); ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2); ctx.fillStyle = 'hsl(222 85% 40%)'; ctx.fill();
        ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke();
        text(ctx, b.sym, 0, 4, size * 0.22, '#fff', 'center', 0, 700);
      }
      ctx.restore();
      this.flash(ctx, since, a, w, h);
      ctx.save();
      ctx.globalAlpha = a * Math.min(1, Math.max(0, (lt - 0.35) / 0.3));
      text(ctx, 'NEUES ABZEICHEN!', w / 2, h * 0.1, 46, '#9fc0ff', 'center', 0, 700);
      title(ctx, b.name, w / 2, h * 0.78, 84, '#ffffff');
      text(ctx, b.desc, w / 2, h * 0.87, 30, '#dbe6ff', 'center', 0, 500);
      if (this.app.practice?.()) text(ctx, 'Übungsmodus – nur zum Ausprobieren, wird nicht gespeichert', w / 2, h * 0.92, 24, '#9fc0ff', 'center', 0, 500);
      ctx.restore();
    });
    ctx.restore();
  }

  drawChestEntry(ctx, time, field, i, e, lt, a) {
    const { w, h } = field;
    const cx = w / 2;
    const look = CHEST_LOOK[e.tier] ?? CHEST_LOOK[1];
    const rarity = e.item?.rarity ?? 1;
    const RL = RARITY_LOOK[rarity];
    const chestY = h * 0.74, chestS = 150;
    // Zeitplan: erstes Fundstück mit Fall, Wackeln und Aufspringen; weitere kommen aus der offenen Kiste
    const burstAt = e.first ? BURST : 0;
    const since = lt - burstAt;                 // Zeit seit dem Aufspringen
    const rise = e.first ? since - 0.15 : lt - 0.1; // Fundstück steigt auf
    // Töne
    if (e.first) {
      if (lt > 0.5) this.once(i, 'thud', () => this.app.sound.thud?.());
      [1.0, 1.4, 1.75].forEach((t, k) => { if (lt > t) this.once(i, `knock${k}`, () => this.app.sound.knock?.(k)); });
      if (since > 0) this.once(i, 'boom', () => {
        this.app.sound.boom?.();
        this.explode(cx, chestY - chestS * 0.3, ['#ffffff', look.ray, '#9fc0ff', '#e3b54a'], 110, 900);
        this.party = new Confetti(w, ['#ffffff', look.ray, look.body, '#9fc0ff'], 120);
      });
    } else if (lt > 0.05) this.once(i, 'more', () => this.explode(cx, chestY - chestS * 0.3, ['#ffffff', look.ray, '#e3b54a'], 50, 900));
    if (rise > 0.75) this.once(i, 'reveal', () => this.app.sound.treasure?.(rarity));
    // Wackeln: vor dem Aufspringen immer wilder, beim Knall kurz heftig
    let shake = 0;
    if (since > 0 && since < 0.5) shake = 26 * (1 - since / 0.5);
    ctx.save();
    if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    pauseLight(() => {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(3,7,20,0.9)';
      ctx.fillRect(-40, -40, w + 80, h + 80);
      // nach dem Aufspringen: Strahlen in der Farbe der Seltenheit hinter dem Fundstück
      if (rise > 0.6) {
        const k = Math.min(1, (rise - 0.6) / 0.4);
        const cols = rarity >= 3 ? [hexA(RL.color, 0.28), 'rgba(255,255,255,0.12)'] : ['rgba(90,134,242,0.22)', 'rgba(255,255,255,0.10)'];
        this.rays(ctx, cx, h * 0.42, time, 0.6 + 0.5 * k, cols, rarity === 4 ? 24 : 16);
      }
      ctx.restore();
      // Kiste: fällt herein, landet mit Stauchen, wackelt
      let y = chestY, sx = 1, sy = 1, rot = 0, lid = 0, glowLight = 0;
      if (e.first) {
        const fall = Math.min(1, lt / 0.5);
        y = chestY - (1 - fall * fall) * (h * 0.9);
        if (lt > 0.5 && lt < 0.75) { const q = (lt - 0.5) / 0.25; sx = 1 + 0.18 * Math.sin(q * Math.PI); sy = 1 - 0.18 * Math.sin(q * Math.PI); }
        if (lt > 0.75 && since < 0) {
          const k = (lt - 0.75) / (burstAt - 0.75); // 0 … 1: wird immer wilder
          rot = Math.sin(lt * (18 + k * 22)) * (0.03 + 0.1 * k);
          y += -Math.abs(Math.sin(lt * (9 + k * 10))) * (6 + 26 * k);
          lid = 0.04 + 0.08 * k * Math.abs(Math.sin(lt * 25));
          glowLight = 0.25 * k;
        }
        if (since >= 0) { lid = Math.min(1, since / 0.22); glowLight = Math.max(0.35, 1 - since * 0.5); if (since < 0.25) { sy = 1 - 0.15 * Math.sin((since / 0.25) * Math.PI); sx = 1 + 0.1 * Math.sin((since / 0.25) * Math.PI); } }
      } else { lid = 1; glowLight = Math.max(0.35, 1 - lt * 0.4); }
      // ist das Fundstück da, rutscht die Kiste nach unten aus dem Bild (Platz für Name und Serie)
      if (rise > 0.9) y += Math.min(1, (rise - 0.9) / 0.5) ** 2 * h * 0.5;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(cx, y + chestS * 0.9);
      ctx.scale(sx, sy);
      ctx.translate(0, -chestS * 0.9);
      ctx.rotate(rot);
      // Licht aus dem Spalt, bevor der Deckel aufgeht
      if (e.first && since < 0 && glowLight > 0) {
        ctx.save();
        ctx.globalAlpha = a * glowLight * 2;
        for (let k = -3; k <= 3; k++) {
          ctx.beginPath();
          ctx.moveTo(k * chestS * 0.25, -chestS * 0.15);
          ctx.lineTo(k * chestS * 0.5 - 30, -chestS * (0.9 + 0.4 * Math.abs(Math.sin(time * 9 + k))));
          ctx.lineTo(k * chestS * 0.5 + 30, -chestS * (0.9 + 0.4 * Math.abs(Math.sin(time * 9 + k))));
          ctx.closePath();
          ctx.fillStyle = k % 2 ? look.ray : '#ffffff';
          ctx.fill();
        }
        ctx.restore();
      }
      drawChest(ctx, e.tier, chestS, lid, since >= 0 || !e.first ? glowLight : 0, time);
      ctx.restore();
      if (e.first) this.rings(ctx, cx, chestY - chestS * 0.3, since, a, look.ray);
      this.drawSparks(ctx, e.first ? since : lt, a);
      // Fundstück: steigt aus der Kiste, dreht sich, wird groß und federt
      if (rise > 0) {
        const p = Math.min(1, rise / 0.75);
        const ease = 1 - (1 - p) ** 3;
        const fy = chestY - chestS * 0.3 + (h * 0.42 - (chestY - chestS * 0.3)) * ease;
        const settle = rise > 0.75 ? 1 + Math.sin((rise - 0.75) * 12) * 0.07 * Math.exp(-(rise - 0.75) * 4) : 1;
        const size = (160 + 380 * ease) * settle;
        const spin = p < 1 ? Math.cos((1 - ease) * Math.PI * 4) : 1; // dreht sich zweimal um sich selbst
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(cx, fy + Math.sin(time * 2) * 6 * (rise > 1 ? 1 : 0));
        ctx.scale(Math.max(0.06, Math.abs(spin)), 1);
        const img = e.item ? treasureArt(e.item.id, true) : null;
        if (img) ctx.drawImage(img, -size / 2, -size / 2, size, size);
        else {
          // alles gesammelt (oder Bild lädt noch): ein Stapel Punkte als Stern
          star(ctx, 0, 0, size * 0.42, '#ffe7a6');
          if (!e.item) text(ctx, `+${e.xp}`, 0, size * 0.02, size * 0.16, '#13245e', 'center', 0, 700);
        }
        ctx.restore();
        // Legendär: funkelnde Sterne kreisen um das Stück
        if (rarity === 4 && rise > 0.75) {
          for (let k = 0; k < 8; k++) {
            const ang = time * 1.4 + (k / 8) * Math.PI * 2;
            ctx.save();
            ctx.globalAlpha = a * (0.6 + 0.4 * Math.sin(time * 5 + k));
            star(ctx, cx + Math.cos(ang) * 320, h * 0.42 + Math.sin(ang) * 230, 14 + 6 * Math.sin(time * 4 + k), k % 2 ? '#ffe7a6' : '#ffffff', time * 2);
            ctx.restore();
          }
        }
      }
      if (e.first) this.flash(ctx, since, a, w, h, 0.32, 0.9);
      if (rise > 0.6 && rise < 0.95 && rarity >= 3) this.flash(ctx, rise - 0.6, a, w, h, 0.35, rarity === 4 ? 0.7 : 0.45);
      // Schrift: oben die Kiste, nach dem Aufspringen Seltenheit, Name und Serie
      ctx.save();
      ctx.globalAlpha = a * Math.min(1, lt / 0.4);
      if (!(rise > 0.75)) text(ctx, e.first ? (since < 0 ? `${e.chestName.toUpperCase()}!` : 'AUF GEHT\'S!') : 'NOCH EIN SCHATZ!', w / 2, h * 0.09, 50, look.ray, 'center', 0, 700);
      ctx.restore();
      if (rise > 0.75) {
        const k = Math.min(1, (rise - 0.75) / 0.25);
        // Banner mit der Seltenheit: springt herein
        const bs = 0.6 + 0.4 * k + Math.sin((rise - 0.75) * 14) * 0.06 * Math.exp(-(rise - 0.75) * 5);
        ctx.save();
        ctx.globalAlpha = a * k;
        ctx.translate(w / 2, h * 0.085);
        ctx.scale(bs, bs);
        ctx.rotate(Math.sin(time * 2.2) * 0.02);
        const label = e.item ? RL.label : 'ALLES GESAMMELT!';
        ctx.font = '700 52px Fredoka, system-ui, sans-serif';
        const bw = Math.max(260, ctx.measureText(label).width + 90);
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -40, bw, 80, 40);
        ctx.fillStyle = e.item ? RL.color : '#ffe7a6';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#0b1233';
        ctx.stroke();
        text(ctx, label, 0, 3, 52, e.item ? RL.ink : '#5a3a00', 'center', 0, 700);
        ctx.restore();
        if (e.item) {
          const set = setOf(e.item);
          const all = setItems(e.item.set);
          const have = all.filter((t) => this.app.profile?.items?.[t.id]).length;
          ctx.save();
          ctx.globalAlpha = a * k;
          title(ctx, e.item.name, w / 2, h * 0.8, 78, '#ffffff');
          text(ctx, `${RARITY[rarity].name} · ${set?.name ?? ''} ${have} von ${all.length}`, w / 2, h * 0.88, 30, '#dbe6ff', 'center', 0, 500);
          if (this.app.practice?.()) text(ctx, 'Übungsmodus – nur zum Ausprobieren, wird nicht gespeichert', w / 2, h * 0.93, 24, '#9fc0ff', 'center', 0, 500);
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = a * k;
          title(ctx, `+${e.xp} Punkte`, w / 2, h * 0.8, 78, '#ffffff');
          ctx.restore();
        }
      }
    });
    ctx.restore();
  }
}

/** Hex-Farbe mit Deckkraft als rgba(). */
function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

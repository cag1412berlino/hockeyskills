// Karriere: eine Karte mit 30 Stationen. Jede Station ist eine Übung auf einer festen Stufe mit
// einem Ziel (so viele Sterne). Wer es schafft, schaltet die nächste Station frei. Alle zehn
// Stationen wartet eine Prüfung im Tricktrainer, für die es drei Sterne braucht.
import { DwellButton, icons, text, title, caption, star } from './ui.js';
import { ButtonScene, LEVEL_NAMES } from './scenebase.js';
import { coachFigure } from './coachfigure.js';

export const REGIONS = [
  { name: 'Anfänger-Insel', level: 1, need: 1, hue: 140 },
  { name: 'Techniker-Tal', level: 2, need: 2, hue: 200 },
  { name: 'Meister-Gipfel', level: 3, need: 2, hue: 275 },
];
export const PER_REGION = 10;

/**
 * Die 30 Stationen. Die Übungen wechseln reihum die Schwerpunkte, damit jede Region alles abdeckt.
 * categories = die Schwerpunkte mit ihren Übungen.
 */
export function stations(categories) {
  // Reihenfolge: aus jedem Schwerpunkt abwechselnd eine Übung; die Tricks sind für die Prüfungen reserviert
  const all = categories.flatMap((c) => c.games);
  const tricks = all.find((g) => g.id === 'tricks') ?? all[all.length - 1];
  const order = [];
  const lists = categories.map((c) => c.games.filter((g) => g !== tricks));
  while (lists.some((l) => l.length)) for (const l of lists) if (l.length) order.push(l.shift());
  let n = 0;
  return REGIONS.flatMap((region, r) => Array.from({ length: PER_REGION }, (_, k) => {
    const i = r * PER_REGION + k;
    const exam = k === PER_REGION - 1;
    return {
      i, region: r, exam,
      // Prüfung: der Tricktrainer, drei Sterne nötig
      game: exam ? tricks : order[n++ % order.length],
      level: region.level,
      need: exam ? 3 : region.need,
    };
  }));
}

/** Sterne je Station (beste Runde) und welche Station als Nächstes dran ist. */
export function careerState(p, categories) {
  const list = stations(categories);
  const best = p.career?.stars ?? {};
  let current = 0;
  while (current < list.length && (best[current] || 0) >= list[current].need) current++;
  return { list, best, current, finished: current >= list.length };
}

/** Verbucht eine Runde an einer Station. Liefert { ok, first, next } (first = gerade zum ersten Mal geschafft). */
export function careerRecord(p, categories, i, stars) {
  const list = stations(categories);
  const st = list[i];
  p.career ??= { stars: {} };
  const before = p.career.stars[i] || 0;
  p.career.stars[i] = Math.max(before, stars);
  // wie viele Stationen am Stück geschafft sind (für die Abzeichen)
  let done = 0;
  while (done < list.length && (p.career.stars[done] || 0) >= list[done].need) done++;
  p.career.done = done;
  const ok = stars >= st.need;
  return { ok, first: ok && before < st.need, need: st.need, next: list[i + 1] ?? null, station: st };
}

/** Lage der Stationen auf der Karte: eine Schlange von unten nach oben, sechs je Reihe. */
function spot(i, w) {
  const cols = 6, row = Math.floor(i / cols), col = i % cols;
  const x = (row % 2 ? cols - 1 - col : col) * ((w - 240) / (cols - 1)) + 120; // nicht zu nah am Rand: dort erkennt die Kamera am schlechtesten
  return { x, y: 868 - row * 152 };
}

export class CareerScene extends ButtonScene {
  plain = true; // dreißig Stationen: einfarbiger Grund ohne Logo

  layout() {
    const { app } = this;
    const { w } = this.field;
    this.state = careerState(app.profile, app.categories);
    const { list, current } = this.state;
    this.spots = list.map((s) => ({ ...s, ...spot(s.i, w) }));
    // Ansprechbar sind alle geschafften Stationen und die aktuelle
    this.buttons = this.spots.filter((s) => s.i <= current).map((s) => new DwellButton({
      x: s.x, y: s.y, r: s.i === current ? 58 : 44,
      color: s.i === current ? '#fff' : `hsl(${REGIONS[s.region].hue} 80% 62%)`,
      icon: s.game.icon,
      onActivate: this.act(() => app.play(s.game, s.level, { career: s.i })),
    }));
    this.buttons.push(new DwellButton({ x: 70, y: 70, r: 44, icon: icons.back, onActivate: this.act(() => app.menu()) }));
    if (!this.greeted) {
      this.greeted = true;
      const s = list[current];
      app.voice.say(s ? `Nächste Station: ${s.game.name}. Du brauchst ${['einen Stern', 'zwei Sterne', 'drei Sterne'][Math.min(3, s.need) - 1] ?? 'Sterne'}.` : 'Du hast alle Stationen geschafft!');
    }
  }

  draw(ctx) {
    const { w } = this.field;
    const { list, best, current, finished } = this.state;
    // Weg zwischen den Stationen
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Der Weg zeichnet sich beim Öffnen von Station 1 aus nach vorn
    const T = this.time;
    const reveal = (1 - (1 - Math.min(1, T / 1.4)) ** 3) * (this.spots.length - 1);
    for (let i = 1; i < this.spots.length; i++) {
      const a = this.spots[i - 1], b = this.spots[i];
      const part = Math.min(1, reveal - (i - 1));
      if (part <= 0) break;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + (b.x - a.x) * part, a.y + (b.y - a.y) * part);
      ctx.lineWidth = 12;
      ctx.strokeStyle = i <= current + 1 ? '#ffffff' : 'rgba(255,255,255,0.3)'; // bis zur nächsten Station durchgezogen
      ctx.stroke();
    }
    // Die aktuelle Station leuchtet in Wellen
    const now = this.spots[Math.min(current, this.spots.length - 1)];
    if (!finished && T > 0.6) {
      for (let k = 0; k < 1; k++) { // eine Welle: nur eine Sache bewegt sich
        const ph = ((T * 0.8 + k * 0.5) % 1);
        ctx.beginPath();
        ctx.arc(now.x, now.y, 62 + ph * 46, 0, Math.PI * 2);
        ctx.lineWidth = 5 * (1 - ph);
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - ph)})`;
        ctx.stroke();
      }
    }
    // Stationen (gesperrte erscheinen nacheinander)
    for (const s of this.spots) {
      const got = best[s.i] || 0;
      if (s.i > current && reveal < s.i - 0.2) continue;
      if (s.i > current) {
        // noch gesperrt
        ctx.beginPath();
        // noch gesperrt: dunkle Scheibe mit weißem Rand und gut lesbarer Nummer (Prüfungen etwas größer, mit Stern)
        ctx.arc(s.x, s.y, s.exam ? 46 : 40, 0, Math.PI * 2);
        ctx.fillStyle = 'hsl(224 70% 10%)';
        ctx.fill();
        ctx.lineWidth = s.exam ? 5 : 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        if (s.exam) star(ctx, s.x, s.y, 22, '#ffffff');
        else text(ctx, String(s.i + 1), s.x, s.y + 2, 32, '#fff', 'center', 0, 600);
      } else {
        // Sterne unter der Station: geholt / nötig
        for (let k = 0; k < 3; k++) {
          const on = k < got, needed = k < s.need;
          if (!on && !needed) continue;
          // an den Wendestationen kommt der Weg von unten: Sterne dann darüber, sonst liegen sie auf der Linie
          const off = s.i === current ? 78 : 62, sy = s.i % 6 === 0 && s.i > 0 ? s.y - off : s.y + off;
          star(ctx, s.x + (k - 1) * 26, sy, 11, on ? '#ffffff' : 'rgba(255,255,255,0.32)');
        }
      }
      if (s.exam && s.i <= current) text(ctx, 'Prüfung', s.x, s.y - (s.i === current ? 76 : 62), 22, '#fff', 'center', 0, 600);
    }
    super.draw(ctx);
    // Der Trainer steht an der aktuellen Station
    const here = this.spots[Math.min(current, this.spots.length - 1)];
    // (derselbe gemalte Trainer wie überall, hier als Brustbild neben der Station)
    const side = here.x > w - 200 ? -1 : 1;
    if (finished && !this.cheered) { coachFigure.react('jubel', 3); this.cheered = true; }
    // alles geschafft: der Trainer jubelt unten links, nicht über der letzten Station
    if (finished) coachFigure.draw(ctx, 150, this.field.h, 520, { crop: 0.5 });
    else coachFigure.draw(ctx, here.x + side * 104, here.y + 56, 250, { crop: 0.45 });

    // Kopf
    const region = REGIONS[list[Math.min(current, list.length - 1)].region];
    title(ctx, 'Karriere', w / 2, 62, 56, '#fff');
    const s = list[current];
    caption(ctx, finished ? 'Alle 30 Stationen geschafft – du bist ein Meister!'
      : w < 1300 ? `Station ${current + 1} von ${list.length} · ${s.game.name} · ${s.need === 1 ? '1 Stern' : `${s.need} Sterne`} nötig` // schmales Feld: kurz, sonst liegt der Text unter dem Zurück-Knopf
      : `${region.name} · Station ${current + 1} von ${list.length}: ${s.game.name} auf „${LEVEL_NAMES[s.level - 1]}“ · ${s.need === 1 ? '1 Stern' : `${s.need} Sterne`} nötig`,
    w / 2, 118, 22, '#fff', 'center');
  }
}
